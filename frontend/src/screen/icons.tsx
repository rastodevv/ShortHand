// -------- Line icons, one size and stroke (lucide's shapes, drawn here: no library for six icons) --------
const Icon = ({ d }: { d: string }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
)
export const MenuIcon = () => <Icon d="M4 6h16M4 12h16M4 18h16" />
export const CloseIcon = () => <Icon d="M18 6 6 18M6 6l12 12" />
export const UpIcon = () => <Icon d="M12 19V5M5 12l7-7 7 7" />
export const StopIcon = () => <Icon d="M7 7h10v10H7z" />
export const PlusIcon = () => <Icon d="M12 5v14M5 12h14" />
export const SearchIcon = () => <Icon d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" />
