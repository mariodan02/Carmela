const IOS_EMOJI_FILES = {
  '💊': '1f48a.png',
  '🍽️': '1f37d-fe0f.png',
  '🍽': '1f37d-fe0f.png',
  '🧼': '1f9fc.png',
  '🩺': '1fa7a.png',
  '📌': '1f4cc.png',
  '🟢': '1f7e2.png',
  '🟠': '1f7e0.png',
  '🚨': '1f6a8.png',
  '📅': '1f4c5.png',
  '⏰': '23f0.png',
  '🔁': '1f501.png',
  '📋': '1f4cb.png',
  '📊': '1f4ca.png',
  '📄': '1f4c4.png',
  '📲': '1f4f2.png',
  '🍎': '1f34e.png',
  '🤖': '1f916.png',
  '🗑️': '1f5d1-fe0f.png',
  '🗑': '1f5d1-fe0f.png',
  '✅': '2705.png',
  '❌': '274c.png',
  '⏳': '23f3.png',
  '👤': '1f464.png',
  '🏷️': '1f3f7-fe0f.png',
  '🏷': '1f3f7-fe0f.png',
  '📝': '1f4dd.png',
  '🕒': '1f552.png',
  '👨‍👩‍👧': '1f468-200d-1f469-200d-1f467.png',
  '➕': '2795.png',
  '💾': '1f4be.png',
};

/**
 * Renders crisp Apple/iOS-style emoji images across all operating systems (including Windows)
 * using local assets in /emojis/.
 */
export default function IosEmoji({ symbol, label = '', className = '' }) {
  const file = IOS_EMOJI_FILES[symbol];
  if (!file) return <span className={className}>{symbol}</span>;
  return (
    <img
      src={`/emojis/${file}`}
      alt={label || symbol}
      aria-hidden={label ? undefined : true}
      className={`ios-emoji ${className}`.trim()}
      draggable={false}
    />
  );
}
