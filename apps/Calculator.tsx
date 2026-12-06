import React, { useState } from 'react';

const Calculator: React.FC = () => {
  const [display, setDisplay] = useState('0');
  const [prevValue, setPrevValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);

  const inputDigit = (digit: string) => {
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      setDisplay(display === '0' ? digit : display + digit);
    }
  };

  const performOperation = (nextOperator: string) => {
    const inputValue = parseFloat(display);

    if (prevValue === null) {
      setPrevValue(inputValue);
    } else if (operator) {
      const currentValue = prevValue || 0;
      const newValue = calculate(currentValue, inputValue, operator);
      setPrevValue(newValue);
      setDisplay(String(newValue));
    }

    setWaitingForOperand(true);
    setOperator(nextOperator);
  };

  const calculate = (prev: number, next: number, op: string) => {
    switch (op) {
      case '+': return prev + next;
      case '-': return prev - next;
      case '*': return prev * next;
      case '/': return prev / next;
      default: return next;
    }
  };

  const handleClear = () => {
    setDisplay('0');
    setPrevValue(null);
    setOperator(null);
    setWaitingForOperand(false);
  };

  const btnClass = (color: string = "bg-gray-200 text-black") => 
    `h-12 rounded-full text-xl font-medium flex items-center justify-center active:opacity-70 transition-opacity ${color}`;

  return (
    <div className="h-full bg-black p-4 flex flex-col">
      <div className="flex-1 flex items-end justify-end mb-4">
        <div className="text-white text-5xl font-light truncate">{display}</div>
      </div>
      <div className="grid grid-cols-4 gap-3">
        <button onClick={handleClear} className={btnClass("bg-gray-400 text-black")}>AC</button>
        <button onClick={() => { const v = parseFloat(display); setDisplay(String(v * -1)) }} className={btnClass("bg-gray-400 text-black")}>+/-</button>
        <button onClick={() => { const v = parseFloat(display); setDisplay(String(v / 100)) }} className={btnClass("bg-gray-400 text-black")}>%</button>
        <button onClick={() => performOperation('/')} className={btnClass("bg-orange-500 text-white")}>÷</button>

        <button onClick={() => inputDigit('7')} className={btnClass("bg-gray-700 text-white")}>7</button>
        <button onClick={() => inputDigit('8')} className={btnClass("bg-gray-700 text-white")}>8</button>
        <button onClick={() => inputDigit('9')} className={btnClass("bg-gray-700 text-white")}>9</button>
        <button onClick={() => performOperation('*')} className={btnClass("bg-orange-500 text-white")}>×</button>

        <button onClick={() => inputDigit('4')} className={btnClass("bg-gray-700 text-white")}>4</button>
        <button onClick={() => inputDigit('5')} className={btnClass("bg-gray-700 text-white")}>5</button>
        <button onClick={() => inputDigit('6')} className={btnClass("bg-gray-700 text-white")}>6</button>
        <button onClick={() => performOperation('-')} className={btnClass("bg-orange-500 text-white")}>−</button>

        <button onClick={() => inputDigit('1')} className={btnClass("bg-gray-700 text-white")}>1</button>
        <button onClick={() => inputDigit('2')} className={btnClass("bg-gray-700 text-white")}>2</button>
        <button onClick={() => inputDigit('3')} className={btnClass("bg-gray-700 text-white")}>3</button>
        <button onClick={() => performOperation('+')} className={btnClass("bg-orange-500 text-white")}>+</button>

        <button onClick={() => inputDigit('0')} className={`col-span-2 ${btnClass("bg-gray-700 text-white")}`}>0</button>
        <button onClick={() => inputDigit('.')} className={btnClass("bg-gray-700 text-white")}>.</button>
        <button onClick={() => performOperation('=')} className={btnClass("bg-orange-500 text-white")}>=</button>
      </div>
    </div>
  );
};

export default Calculator;
