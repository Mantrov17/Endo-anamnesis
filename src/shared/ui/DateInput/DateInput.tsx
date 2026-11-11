import React, { useState } from "react";

import { Input } from "@/shared/ui/Input";

interface DateInputProps {
  label: string;

  /** ISO-дата (YYYY-MM-DD) или пустая строка */
  value: string;

  /** Возвращает ISO (YYYY-MM-DD) или "" */
  onChange: (iso: string) => void;

  placeholder?: string;
  error?: string;
  disabled?: boolean;
}

/*
 * ISO (YYYY-MM-DD) → DD.MM.YYYY
 */
const isoToDisplay = (iso: string | undefined | null): string => {
  if (!iso) return "";

  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);

  if (!match) return "";

  return `${match[3]}.${match[2]}.${match[1]}`;
};

/*
 * DD.MM.YYYY → ISO (YYYY-MM-DD)
 *
 * Неполная или некорректная дата
 * возвращает null.
 */
const displayToIso = (display: string): string | null => {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(display);

  if (!match) return null;

  const [, dd, mm, yyyy] = match;

  const day = Number(dd);
  const month = Number(mm);
  const year = Number(yyyy);

  if (year < 1900 || year > 2100) return null;
  if (month < 1 || month > 12) return null;

  const daysInMonth = new Date(year, month, 0).getDate();

  if (day < 1 || day > daysInMonth) return null;

  return `${yyyy}-${mm}-${dd}`;
};

/*
 * Автоматическое форматирование при вводе
 * даты с нуля.
 *
 * Пример:
 * 05112026 → 05.11.2026
 */
const autoFormat = (raw: string): string => {
  const digits = raw.replace(/\D/g, "").slice(0, 8);

  if (digits.length <= 2) {
    return digits;
  }

  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  }

  return `${digits.slice(0, 2)}.` + `${digits.slice(2, 4)}.` + digits.slice(4);
};

/*
 * ВАЖНОЕ ИЗМЕНЕНИЕ.
 *
 * Если дата уже содержит точки,
 * не перестраиваем все цифры заново.
 *
 * Благодаря этому удаление одной цифры
 * внутри существующей даты не сдвигает
 * остальные цифры и не очищает поле.
 *
 * Если ввод идёт только цифрами,
 * автоматически добавляем точки.
 */
const formatUserInput = (raw: string): string => {
  const cleaned = raw.replace(/[^\d.]/g, "").slice(0, 10);

  if (!cleaned.includes(".")) {
    return autoFormat(cleaned);
  }

  /*
   * Автоматически добавляем вторую точку
   * при последовательном наборе даты.
   *
   * Например:
   * 05.112 → 05.11.2
   *
   * При редактировании готовой даты
   * обе точки уже присутствуют,
   * поэтому цифры не сдвигаются.
   */
  if (/^\d{2}\.\d{3,}$/.test(cleaned)) {
    return (`${cleaned.slice(0, 5)}.` + cleaned.slice(5)).slice(0, 10);
  }

  return cleaned;
};

export const DateInput: React.FC<DateInputProps> = ({
  label,
  value,
  onChange,
  placeholder = "дд.мм.гггг",
  error,
  disabled,
}) => {
  /*
   * null означает, что поле сейчас
   * не редактируется.
   *
   * В таком случае отображаем дату,
   * полученную от родительской формы.
   *
   * Во время редактирования используем
   * отдельную строку, даже если она
   * временно неполная.
   */
  const [editingText, setEditingText] = useState<string | null>(null);

  const display = editingText ?? isoToDisplay(value);

  /*
   * Начало редактирования.
   */
  const handleFocus = () => {
    setEditingText(isoToDisplay(value));
  };

  /*
   * Изменение текста.
   *
   * НЕ отправляем пустое значение в форму,
   * когда удалена только одна цифра.
   *
   * Родительская форма получает значение
   * только после ввода корректной даты
   * либо полного очищения поля.
   */
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextText = formatUserInput(event.target.value);

    setEditingText(nextText);

    /*
     * Пользователь действительно удалил
     * всё содержимое.
     */
    if (nextText === "") {
      if (value !== "") {
        onChange("");
      }

      return;
    }

    /*
     * Проверяем, завершён ли ввод даты.
     */
    const iso = displayToIso(nextText);

    /*
     * Пока дата неполная, сохраняем
     * только локальную строку.
     *
     * Значение родительской формы
     * не трогаем.
     */
    if (iso === null) {
      return;
    }

    /*
     * Дата полностью введена и корректна.
     */
    if (iso !== value) {
      onChange(iso);
    }
  };

  /*
   * Завершение редактирования.
   *
   * Если дата корректна, оставляем её.
   * Если неполная, возвращаем последнее
   * сохранённое значение.
   */
  const handleBlur = () => {
    if (editingText !== null) {
      const iso = displayToIso(editingText);

      if (iso !== null && iso !== value) {
        onChange(iso);
      }
    }

    /*
     * Переходим к отображению значения
     * из родительской формы.
     *
     * useEffect и синхронный setState
     * внутри эффекта не нужны.
     */
    setEditingText(null);
  };

  /*
   * Показываем ошибку только для
   * полностью введённой, но неверной даты.
   *
   * При удалении одной цифры ошибка
   * не появляется на каждом нажатии.
   */
  const localError =
    editingText !== null &&
    editingText.length === 10 &&
    displayToIso(editingText) === null
      ? "Проверьте правильность даты"
      : undefined;

  return (
    <Input
      label={label}
      type="text"
      value={display}
      onFocus={handleFocus}
      onChange={handleChange}
      onBlur={handleBlur}
      placeholder={placeholder}
      inputMode="numeric"
      maxLength={10}
      autoComplete="off"
      error={error ?? localError}
      disabled={disabled}
    />
  );
};
