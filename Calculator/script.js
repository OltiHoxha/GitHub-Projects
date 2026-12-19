
const calculator = document.querySelector('.calculator');
const keys = calculator.querySelector('.calculator__keys');
const display = document.querySelector('.calculator__display');

keys.addEventListener('click', e => {
    if (e.target.matches('button')) {
        const key = e.target;
        const action = key.dataset.action;
        const keyContent = key.textContent;
        const displayedNum = display.textContent;
        const previousKeyType = calculator.dataset.previousKeyType;

        Array.from(key.parentNode.children)
            .forEach(k => k.classList.remove('is-depressed'));

        if (!action) {
            if (
                displayedNum === '0' ||
                previousKeyType === 'operator' ||
                previousKeyType === 'calculate'
            ) {
                display.textContent = keyContent;
            } else {
                display.textContent = displayedNum + keyContent;
            }

            calculator.dataset.previousKeyType = 'number';
        }

        if (action === 'decimal') {
            if (!displayedNum.includes('.')) {
                display.textContent = displayedNum + '.';
            }

            calculator.dataset.previousKeyType = 'decimal';
        }

        if (
            action === 'add' ||
            action === 'subtract' ||
            action === 'multiply' ||
            action === 'divide'
        ) {
            const firstValue = calculator.dataset.firstValue;
            const operator = calculator.dataset.operator;
            const secondValue = displayedNum;

            if (
                firstValue &&
                operator &&
                previousKeyType !== 'operator' &&
                previousKeyType !== 'calculate'
            ) {
                const calculation = calculate(
                    firstValue,
                    operator,
                    secondValue
                );

                display.textContent = calculation;
                calculator.dataset.firstValue = calculation;
            } else {
                calculator.dataset.firstValue = displayedNum;
            }

            key.classList.add('is-depressed');
            calculator.dataset.operator = action;
            calculator.dataset.previousKeyType = 'operator';
        }

        if (action === 'clear') {
            display.textContent = '0';

            delete calculator.dataset.firstValue;
            delete calculator.dataset.operator;
            delete calculator.dataset.secondValue;

            calculator.dataset.previousKeyType = 'clear';
        }

        if (action === 'calculate') {
            const firstValue = calculator.dataset.firstValue;
            const operator = calculator.dataset.operator;
            const secondValue = displayedNum;

            if (firstValue && operator) {
                display.textContent = calculate(
                    firstValue,
                    operator,
                    secondValue
                );
            }

            calculator.dataset.previousKeyType = 'calculate';
        }
    }
});

function calculate(n1, operator, n2) {
    const firstNum = parseFloat(n1);
    const secondNum = parseFloat(n2);

    if (operator === 'add') {
        return firstNum + secondNum;
    }

    if (operator === 'subtract') {
        return firstNum - secondNum;
    }

    if (operator === 'multiply') {
        return firstNum * secondNum;
    }

    if (operator === 'divide') {
        return firstNum / secondNum;
    }
}
