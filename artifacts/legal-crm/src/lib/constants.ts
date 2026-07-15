export const STATUS_LABELS: Record<string, string> = {
  new: "Новая",
  in_progress: "В работе",
  completed: "Архив",
};

export const STATUS_COLORS: Record<string, string> = {
  new: "bg-green-100 text-green-800 border-green-300",
  in_progress: "bg-yellow-100 text-yellow-800 border-yellow-300",
  completed: "bg-blue-100 text-blue-800 border-blue-300",
};

export const STATUS_DOT: Record<string, string> = {
  new: "bg-green-500",
  in_progress: "bg-yellow-500",
  completed: "bg-blue-500",
  overdue: "bg-red-500",
};

export const ROLE_LABELS: Record<string, string> = {
  secretary: "Секретарь",
  lawyer: "Юрист",
  admin: "Администратор",
};

export const DOCUMENT_TYPES = [
  { value: "internal", label: "Внутренний" },
  { value: "incoming", label: "Входящий" },
  { value: "outgoing", label: "Исходящий" },
];

export const DIRECTION_TYPES = [
  { value: "договор", label: "Договор" },
  { value: "служебная записка", label: "Служебная записка" },
  { value: "претензия", label: "Претензия" },
  { value: "письмо", label: "Письмо" },
];

export const GUARANTOR_OPTIONS = [
  { value: "Гос органы", label: "Гос органы" },
  { value: "Портнов", label: "Портнов" },
  { value: "Телегузов", label: "Телегузов" },
  { value: "Сухина", label: "Сухина" },
];
