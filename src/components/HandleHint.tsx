import React, { useEffect, useState } from "react";

// One flag for the whole site: the directory shuffles, so a per-handle flag
// would bring the nudge back on nearly every visit.
const STORAGE_KEY = "ff-handle-hint-seen";

type HandleHintProps = {
	/** The federated handle, e.g. "kiwa@tiggi.es". */
	acct: string;
	/** The server the account lives on, shown in the explanation. */
	instanceDomain: string;
	/**
	 * Onboarding mode: start visible and stay visible until the visitor has
	 * hovered it once. After that it is "seen" and hides on mouse-out (and on
	 * later visits).
	 */
	defaultOpen?: boolean;
};

/**
 * A handle (`@name@server`) with a small info affordance attached to it.
 * Normally hover/focus/tap reveals the note; in `defaultOpen` mode the note
 * is shown up front as a one-time nudge.
 */
export default function HandleHint({
	acct,
	instanceDomain,
	defaultOpen = false,
}: HandleHintProps) {
	const [open, setOpen] = useState(defaultOpen);
	const [visited, setVisited] = useState(false);

	// If this visitor already acknowledged the nudge, don't show it again.
	useEffect(() => {
		if (!defaultOpen) return;
		try {
			if (localStorage.getItem(STORAGE_KEY)) setOpen(false);
		} catch {
			/* storage unavailable — just show it */
		}
	}, [defaultOpen]);

	const toggle = (e: React.MouseEvent | React.KeyboardEvent) => {
		e.preventDefault();
		e.stopPropagation();
		setOpen((v) => !v);
		if (defaultOpen) setVisited(true);
	};

	const handleEnter = () => {
		if (defaultOpen) setVisited(true);
	};

	const handleLeave = () => {
		if (defaultOpen && visited) {
			setOpen(false);
			try {
				localStorage.setItem(STORAGE_KEY, "1");
			} catch {
				/* ignore */
			}
		}
	};

	const panelVisibility = open
		? "block"
		: "hidden group-hover/hint:block group-focus-within/hint:block";

	return (
		<span
			className="group/hint relative inline-flex items-center gap-1.5"
			onMouseEnter={handleEnter}
			onMouseLeave={handleLeave}
		>
			<span className="text-[#31dcb2] text-sm">@{acct}</span>
			<span
				role="button"
				tabIndex={0}
				aria-label="What does this handle mean?"
				aria-expanded={open}
				onClick={toggle}
				onKeyDown={(e) => {
					if (e.key === "Enter" || e.key === " ") toggle(e);
				}}
				className="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#31dcb2]/60 text-[10px] font-bold leading-none text-[#31dcb2] hover:bg-[#31dcb2]/15"
			>
				i
			</span>
			<span
				role="tooltip"
				className={`${panelVisibility} absolute left-0 top-full z-30 mt-2 w-56 rounded-lg border border-[#31dcb2]/40 bg-[#12384b] p-3 text-left shadow-xl lg:left-auto lg:right-full lg:top-1/2 lg:mr-3 lg:mt-0 lg:-translate-y-1/2`}
			>
				<span className="absolute -top-1.5 left-6 h-3 w-3 rotate-45 border-l border-t border-[#31dcb2]/40 bg-[#12384b] lg:hidden" />
				<span className="absolute -right-1.5 top-1/2 hidden h-3 w-3 -translate-y-1/2 rotate-45 border-r border-t border-[#31dcb2]/40 bg-[#12384b] lg:block" />
				<span className="block text-sm font-bold text-[#31dcb2]">
					1. This is a fediverse handle
				</span>
				<span className="mt-1 block text-xs leading-relaxed text-white/80">
					On most apps you are just <strong>@name</strong>. Here, the
					last part is the server someone calls home (
					{instanceDomain}). People live on all sorts of servers and
					can still follow, reply, and hang out with you.
				</span>
			</span>
		</span>
	);
}
