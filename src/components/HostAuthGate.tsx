import { useState } from "react";
import { Icon } from "./Icons";
import { AuthModal } from "./Header";

/** نمایش پیام ورود برای کاربرانی که هنوز حساب کاربری ندارند. */
export function HostAuthGate({ title, text }: { title: string; text: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="hp-card hp-gate">
      <div className="hp-gate-icon">
        <Icon name="user" size={26} />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
        ورود / ثبت‌نام
      </button>
      {open && <AuthModal onClose={() => setOpen(false)} />}
    </div>
  );
}
