export function useSelection(selectedIds, setSelectedIds) {
  function toggleSelection(id) {
    setSelectedIds((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }
      if (current.length >= 5) {
        return current;
      }
      return [...current, id];
    });
  }

  return { toggleSelection };
}
