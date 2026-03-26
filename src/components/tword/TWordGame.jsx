import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { wordlyApi } from "@/api";
import { Notification } from "@/components/common";
import "./TWordGame.css";

function useLocalToast() {
  const [toast, setToast] = useState(null);
  const [dismissing, setDismissing] = useState(false);

  const showToast = useCallback((variant, message) => {
    setDismissing(false);
    setToast({ variant, message });
  }, []);

  useEffect(() => {
    if (!toast || dismissing) return;
    const timer = setTimeout(() => setDismissing(true), 4000);
    return () => clearTimeout(timer);
  }, [toast, dismissing]);

  useEffect(() => {
    if (!dismissing) return;
    const timer = setTimeout(() => {
      setToast(null);
      setDismissing(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [dismissing]);

  const toastNode = toast ? (
    <div className={`tword-toast${dismissing ? " dismissing" : ""}`}>
      <Notification variant={toast.variant}>{toast.message}</Notification>
    </div>
  ) : null;

  return { showToast, toastNode };
}

export default function TWordGame() {
  const { showToast, toastNode } = useLocalToast();
  const navigate = useNavigate();

  const [phase, setPhase] = useState("idle"); // idle | playing | won | lost
  const [gameId, setGameId] = useState(null);
  const [wordLength, setWordLength] = useState(5);
  const [maxAttempts, setMaxAttempts] = useState(6);
  const [board, setBoard] = useState([]);
  const [currentRow, setCurrentRow] = useState([]);
  const [loading, setLoading] = useState(false);
  const [claimLoading, setClaimLoading] = useState(false);
  const [revealedWord, setRevealedWord] = useState(null);
  const [shouldFocus, setShouldFocus] = useState(false);

  const inputRefs = useRef([]);

  // Focus first cell after render
  useEffect(() => {
    if (shouldFocus) {
      setShouldFocus(false);
      inputRefs.current[0]?.focus();
    }
  }, [shouldFocus]);

  // Restore game on mount
  useEffect(() => {
    const savedId = localStorage.getItem("tword_game_id");
    if (!savedId) return;

    wordlyApi
      .getState(savedId)
      .then((data) => {
        if (data.status === "won" || data.status === "lost") {
          localStorage.removeItem("tword_game_id");
          return;
        }
        setGameId(savedId);
        setWordLength(data.word_length || 5);
        setMaxAttempts(data.max_attempts || 6);
        const rows = (data.attempts || []).map((g) => ({
          letters: g.guess.split(""),
          feedback: g.feedback.map((f) => f.result),
        }));
        setBoard(rows);
        setCurrentRow(Array(data.word_length || 5).fill(""));
        setPhase("playing");
      })
      .catch(() => {
        localStorage.removeItem("tword_game_id");
      });
  }, []);

  const startGame = async () => {
    setLoading(true);
    try {
      const data = await wordlyApi.start();
      const len = data.word_length || 5;
      const max = data.max_attempts || 6;
      localStorage.setItem("tword_game_id", data.game_id);
      setGameId(data.game_id);
      setWordLength(len);
      setMaxAttempts(max);
      setBoard([]);
      setCurrentRow(Array(len).fill(""));
      setRevealedWord(null);
      setPhase("playing");
      setShouldFocus(true);
    } catch (err) {
      showToast("error", err.message || "Не удалось начать игру");
    } finally {
      setLoading(false);
    }
  };

  const submitGuess = async () => {
    const word = currentRow.join("");
    if (word.length < wordLength) {
      showToast("warning", "Введите все буквы");
      return;
    }

    setLoading(true);
    try {
      const data = await wordlyApi.guess(gameId, word.toLowerCase());
      const feedback = data.feedback || [];
      const newRow = {
        letters: word.split(""),
        feedback: feedback.map((f) => f.result),
      };
      const newBoard = [...board, newRow];
      setBoard(newBoard);
      setCurrentRow(Array(wordLength).fill(""));

      if (data.is_win) {
        setPhase("won");
        localStorage.removeItem("tword_game_id");
        showToast("success", "Вы угадали! Бонусная категория разблокирована");
      } else if (data.status === "lost" || data.remaining_attempts === 0) {
        setPhase("lost");
        setRevealedWord(data.target_word_revealed || null);
        localStorage.removeItem("tword_game_id");
      } else {
        setShouldFocus(true);
      }
    } catch (err) {
      showToast("error", err.message || "Ошибка при отправке слова");
    } finally {
      setLoading(false);
    }
  };

  const playAgain = () => {
    setPhase("idle");
    setBoard([]);
    setCurrentRow([]);
    setGameId(null);
    setRevealedWord(null);
  };

  const claimBonus = async () => {
    setClaimLoading(true);

    try {
      const data = await wordlyApi.getUserStatus();

      if (data?.winners) {
        navigate("/user");
        return;
      }

      showToast("warning", "Бонус пока недоступен");
    } catch (err) {
      showToast("error", err.message || "Не удалось проверить статус бонуса");
    } finally {
      setClaimLoading(false);
    }
  };

  const handleInput = (index, value) => {
    if (value && /^[a-zA-Z]$/.test(value)) {
      showToast("warning", "Можно вводить только русские буквы");
      return;
    }
    if (!/^[а-яёА-ЯЁ]?$/.test(value)) return;
    const next = [...currentRow];
    next[index] = value.toUpperCase();
    setCurrentRow(next);
    if (value && index < wordLength - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !currentRow[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === "ArrowRight" && index < wordLength - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
    if (e.key === "Enter") {
      e.preventDefault();
      submitGuess();
    }
  };

  // Idle — start button
  if (phase === "idle") {
    return (
      <div className="tword">
        {toastNode}
        <div className="tword-idle">
          <p className="tword-desc">Нажмите кнопку, чтобы получить слово и начать угадывать</p>
          <button className="tword-btn tword-btn--primary" onClick={startGame} disabled={loading}>
            {loading ? "Загрузка..." : "Начать игру"}
          </button>
        </div>
      </div>
    );
  }

  // Completed rows
  const completedRows = board.map((row, ri) => (
    <div className="tword-row" key={`done-${ri}`}>
      {row.letters.map((letter, ci) => (
        <input
          key={ci}
          className={`tword-cell tword-cell--${row.feedback[ci] || "absent"}`}
          value={letter}
          readOnly
          tabIndex={-1}
        />
      ))}
    </div>
  ));

  // Current editable row
  const editableRow =
    phase === "playing" ? (
      <div className="tword-row">
        {currentRow.map((letter, ci) => (
          <input
            key={ci}
            ref={(el) => (inputRefs.current[ci] = el)}
            className="tword-cell"
            maxLength={1}
            value={letter}
            onChange={(e) => handleInput(ci, e.target.value)}
            onKeyDown={(e) => handleKeyDown(ci, e)}
            disabled={loading}
          />
        ))}
      </div>
    ) : null;

  // Empty placeholder rows
  const emptyCount = maxAttempts - board.length - (phase === "playing" ? 1 : 0);
  const emptyRows = Array.from({ length: Math.max(0, emptyCount) }, (_, ri) => (
    <div className="tword-row" key={`empty-${ri}`}>
      {Array.from({ length: wordLength }, (_, ci) => (
        <input key={ci} className="tword-cell tword-cell--empty" value="" readOnly tabIndex={-1} />
      ))}
    </div>
  ));

  return (
    <div className="tword">
      {toastNode}

      <div className="tword-board">
        {completedRows}
        {editableRow}
        {emptyRows}
      </div>

      {phase === "playing" && (
        <div className="tword-actions">
          <button
            className="tword-btn tword-btn--primary"
            onClick={submitGuess}
            disabled={loading || currentRow.join("").length < wordLength}
          >
            {loading ? "..." : "Ввести"}
          </button>
        </div>
      )}

      {phase === "won" && (
        <div className="tword-result">
          <h3>Поздравляем!</h3>
          <p>Вы угадали слово за {board.length} {board.length === 1 ? "попытку" : board.length < 5 ? "попытки" : "попыток"}</p>
          <button
            type="button"
            className="tword-btn tword-btn--primary"
            onClick={claimBonus}
            disabled={claimLoading}
          >
            {claimLoading ? "Проверяем..." : "Забрать бонус"}
          </button>
        </div>
      )}

      {phase === "lost" && (
        <div className="tword-result">
          <h3>Не угадали</h3>
          {revealedWord && (
            <p>Загаданное слово: <span className="tword-result-word">{revealedWord}</span></p>
          )}
          <button className="tword-btn tword-btn--secondary" onClick={playAgain}>
            Играть ещё
          </button>
        </div>
      )}
    </div>
  );
}
