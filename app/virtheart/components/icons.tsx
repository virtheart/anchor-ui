import type { SVGProps } from "react";

export type IconName =
  | "overview"
  | "mail"
  | "audit"
  | "users"
  | "logout"
  | "menu"
  | "refresh"
  | "arrow"
  | "send"
  | "check"
  | "alert"
  | "server"
  | "phone"
  | "shield"
  | "key"
  | "chat"
  | "card"
  | "chart"
  | "sparkles"
  | "search"
  | "plus";

type IconProps = Omit<SVGProps<SVGSVGElement>, "name"> & {
  name: IconName;
  size?: number;
};

export function Icon({ name, size = 20, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {name === "overview" && (
        <>
          <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
        </>
      )}
      {name === "mail" && (
        <>
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="m4 7.5 8 5.5 8-5.5" />
        </>
      )}
      {name === "audit" && (
        <>
          <path d="M9.5 6.5h10M9.5 12h10M9.5 17.5h6" />
          <circle cx="4.75" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="4.75" cy="12" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="4.75" cy="17.5" r="1.1" fill="currentColor" stroke="none" />
        </>
      )}
      {name === "users" && (
        <>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3.5 19c.55-3.2 2.75-5 5.5-5s4.95 1.8 5.5 5" />
          <circle cx="17.25" cy="9" r="2.2" />
          <path d="M16.25 14.6c2.2.2 3.7 1.7 4.25 4.1" />
        </>
      )}
      {name === "logout" && (
        <>
          <path d="M10 4.5H6.5A2.5 2.5 0 0 0 4 7v10a2.5 2.5 0 0 0 2.5 2.5H10" />
          <path d="M15 8.5l3.5 3.5L15 15.5" />
          <path d="M18.5 12H9.5" />
        </>
      )}
      {name === "menu" && (
        <>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </>
      )}
      {name === "refresh" && (
        <>
          <path d="M20 11a8 8 0 0 0-14.6-4.6L4 8" />
          <path d="M4 4v4h4" />
          <path d="M4 13a8 8 0 0 0 14.6 4.6L20 16" />
          <path d="M20 20v-4h-4" />
        </>
      )}
      {name === "arrow" && (
        <>
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </>
      )}
      {name === "send" && (
        <>
          <path d="m21 3-7.2 18-3.3-7.5L3 10.2 21 3Z" />
          <path d="m10.5 13.5 4.8-4.8" />
        </>
      )}
      {name === "check" && (
        <>
          <path d="m5 12 4.2 4.2L19 6.5" />
        </>
      )}
      {name === "alert" && (
        <>
          <path d="M10.3 4.2 2.8 17.3A2 2 0 0 0 4.5 20h15a2 2 0 0 0 1.7-2.7L13.7 4.2a2 2 0 0 0-3.4 0Z" />
          <path d="M12 9v4" />
          <circle cx="12" cy="16.5" r="0.9" fill="currentColor" stroke="none" />
        </>
      )}
      {name === "server" && (
        <>
          <rect x="3.5" y="4" width="17" height="7" rx="2.5" />
          <rect x="3.5" y="13" width="17" height="7" rx="2.5" />
          <path d="M7 7.5h.01M7 16.5h.01" />
        </>
      )}
      {name === "phone" && (
        <>
          <rect x="6.5" y="2.8" width="11" height="18.4" rx="3" />
          <path d="M10.5 5.8h3" />
          <path d="M11 18.2h2" />
        </>
      )}
      {name === "shield" && (
        <>
          <path d="M12 3.2 5 6v5.3c0 4.2 2.9 7.6 7 9.5 4.1-1.9 7-5.3 7-9.5V6l-7-2.8Z" />
          <path d="m9.3 12 1.8 1.8 3.6-3.6" />
        </>
      )}
      {name === "key" && (
        <>
          <circle cx="8" cy="15" r="4" />
          <path d="m11 12 8.5-8.5" />
          <path d="m16.5 6.5 2.5 2.5" />
          <path d="m14 9 2 2" />
        </>
      )}
      {name === "chat" && (
        <>
          <path d="M4 5.5h16v11.5a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2Z" />
          <path d="M7.5 10h9M7.5 13.5h6" />
        </>
      )}
      {name === "card" && (
        <>
          <rect x="2.5" y="5" width="19" height="14" rx="3" />
          <path d="M2.5 9.5h19" />
          <path d="M6.5 14.5h4" />
        </>
      )}
      {name === "chart" && (
        <>
          <path d="M4 20V4" />
          <path d="M4 20h16" />
          <path d="M8 16v-4" />
          <path d="M12.5 16V8" />
          <path d="M17 16v-6" />
        </>
      )}
      {name === "sparkles" && (
        <>
          <path d="M12 3.5 13.6 8l4.4 1.6-4.4 1.6L12 15.6l-1.6-4.4L6 9.6 10.4 8 12 3.5Z" />
          <path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
        </>
      )}
      {name === "search" && (
        <>
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </>
      )}
      {name === "plus" && (
        <>
          <path d="M12 5v14M5 12h14" />
        </>
      )}
    </svg>
  );
}
