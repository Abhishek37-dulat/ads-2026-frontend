import { Icon } from "./Icon";

export function Topbar({
  title,
  sub,
  actions,
}: {
  title: string;
  sub?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="topbar">
      <div className="crumb">
        <span className="crumb-h">{title}</span>
        {sub && (
          <>
            <span className="muted">/</span>
            <span className="crumb-sub">{sub}</span>
          </>
        )}
      </div>
      <div className="topbar-spacer" />
      <div className="search">
        <Icon name="search" size={15} />
        <span>Search campaigns…</span>
        <kbd>⌘K</kbd>
      </div>
      <button className="icon-btn">
        <Icon name="bell" size={17} />
        <span className="ping" />
      </button>
      {actions}
    </header>
  );
}
