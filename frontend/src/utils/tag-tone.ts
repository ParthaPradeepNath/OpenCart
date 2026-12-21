const TONES = [
  "border-[#2c6bfa]/25 bg-[#2c6bfa]/10 text-[#1e4ebe] dark:text-[#a8c2ff]",
  "border-[#a8742a]/25 bg-[#a8742a]/12 text-[#8a5f20] dark:text-[#e8bd7a]",
  "border-[#187a4b]/25 bg-[#187a4b]/12 text-[#136c41] dark:text-[#8fd8b2]",
  "border-[#6a50c8]/25 bg-[#6a50c8]/12 text-[#5840b0] dark:text-[#c2b4f7]",
  "border-[#c2403f]/25 bg-[#c2403f]/10 text-[#a83534] dark:text-[#f3a6a5]",
  "border-[#147882]/25 bg-[#147882]/12 text-[#11626b] dark:text-[#8fd6dd]",
];

export function tagTone(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return TONES[(hash >>> 0) % TONES.length];
}
