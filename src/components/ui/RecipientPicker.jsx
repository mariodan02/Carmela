export default function RecipientPicker({ recipients, selectedId, onSelect, label = 'Per chi?' }) {
  if (recipients.length < 2) return null;

  return (
    <label className="care-picker">
      <span>{label}</span>
      <select value={selectedId} onChange={(event) => onSelect(event.target.value)}>
        {recipients.map((person) => (
          <option key={person.id} value={person.id}>{person.nickname}</option>
        ))}
      </select>
    </label>
  );
}
