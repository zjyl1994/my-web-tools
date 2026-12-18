import { createRandomSource } from '../../utils/random.ts';

const getRandomNumbers = (maxNumber: number, numberCount: number) => {
    const random = createRandomSource();
    const numbers = new Set<number>();
    while (numbers.size < numberCount) {
        numbers.add(Number(random(BigInt(maxNumber))) + 1);
    }
    return [...numbers].sort((a, b) => a - b).map((num) => String(num).padStart(2, '0'));
};

export const superLottoGen = () => getRandomNumbers(35, 5).join(' ') + ' + ' + getRandomNumbers(12, 2).join(' ');
export const markSixGen = () => getRandomNumbers(49, 6).join(' ');
