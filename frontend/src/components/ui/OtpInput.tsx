import { useState, useCallback, useEffect } from 'react';

const BOX_COUNT = 6;

type OtpInputProps = {
  value: string;
  onChange: (code: string) => void;
  disabled?: boolean;
};

export const OtpInput = ({ value, onChange, disabled }: OtpInputProps) => {
  const [digits, setDigits] = useState<string[]>(Array(BOX_COUNT).fill(''));

  useEffect(() => {
    if (value !== digits.join('')) {
      setDigits(value.split('').concat(Array(BOX_COUNT - value.length).fill('')));
    }
  }, [value]);

  const handleInput = useCallback(
    (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
      const { value: inputValue } = e.target;
      const digit = inputValue.replace(/\D/g, '');

      if (!digit) return;

      const next = [...digits];
      next[index] = digit;

      if (index < BOX_COUNT - 1 && digit) {
        setDigits(next);
        const nextInput = document.getElementById(`otp-${index + 1}`);
        nextInput?.focus();
      } else {
        setDigits(next);
      }

      onChange(next.join(''));
    },
    [digits, onChange]
  );

  const handleKeyDown = useCallback(
    (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Backspace' && !digits[index] && index > 0) {
        const prevInput = document.getElementById(`otp-${index - 1}`);
        prevInput?.focus();
      }
      if (e.key === 'ArrowLeft' && index > 0) {
        document.getElementById(`otp-${index - 1}`)?.focus();
      }
      if (e.key === 'ArrowRight' && index < BOX_COUNT - 1) {
        document.getElementById(`otp-${index + 1}`)?.focus();
      }
    },
    [digits]
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault();
      const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, BOX_COUNT);
      if (!pasted) return;

      const next = pasted.split('').concat(Array(BOX_COUNT - pasted.length).fill(''));
      setDigits(next);
      onChange(next.join(''));
    },
    [onChange]
  );

  const handleFocus = useCallback((index: number) => {
    const input = document.getElementById(`otp-${index}`);
    input?.focus();
  }, []);

  const firstEmptyIndex = digits.findIndex((d) => !d);
  const autoFocusIndex = firstEmptyIndex === -1 ? BOX_COUNT - 1 : firstEmptyIndex;

  useEffect(() => {
    document.getElementById(`otp-${autoFocusIndex}`)?.focus();
  }, [autoFocusIndex]);

  return (
    <div className="flex gap-2 sm:gap-3 justify-center w-full">
      {Array.from({ length: BOX_COUNT }).map((_, i) => (
        <input
          key={i}
          id={`otp-${i}`}
          type="text"
          maxLength={1}
          value={digits[i]}
          onChange={(e) => handleInput(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={() => handleFocus(i)}
          disabled={disabled}
          className="w-11 h-12 sm:w-12 sm:h-14 text-center text-lg font-bold text-[#0b1320] rounded-xl border border-slate-200 focus:border-[#e5b93b] focus:ring-2 focus:ring-amber-400/30 outline-none transition-all"
        />
      ))}
    </div>
  );
};