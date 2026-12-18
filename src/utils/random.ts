// Reuse random bytes across a batch; rejection sampling keeps every outcome equally likely.
export function createRandomSource() {
  const buffer = new Uint32Array(1024);
  let offset = buffer.length;

  function nextWord() {
    if (offset === buffer.length) {
      crypto.getRandomValues(buffer);
      offset = 0;
    }
    return buffer[offset++];
  }

  return (range: bigint) => {
    const space = 1n << 64n;
    const limit = space - space % range;
    let sample: bigint;
    do {
      sample = (BigInt(nextWord()) << 32n) | BigInt(nextWord());
    } while (sample >= limit);
    return sample % range;
  };
}
