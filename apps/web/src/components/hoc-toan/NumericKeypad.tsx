interface NumericKeypadProps {
  onInput: (value: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  disabled?: boolean;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '/'] as const;

export default function NumericKeypad({
  onInput,
  onBackspace,
  onClear,
  disabled = false,
}: NumericKeypadProps) {
  return (
    <div className="learn-keypad" role="group" aria-label="Bàn phím số lớn">
      {KEYS.map((key) => (
        <button
          type="button"
          key={key}
          disabled={disabled}
          onClick={() => onInput(key)}
          aria-label={`Nhập ${key}`}
        >
          {key}
        </button>
      ))}
      <button
        type="button"
        disabled={disabled}
        onClick={onBackspace}
        aria-label="Xóa một ký tự"
      >
        ⌫
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onClear}
        aria-label="Xóa toàn bộ"
      >
        Xóa
      </button>
    </div>
  );
}
