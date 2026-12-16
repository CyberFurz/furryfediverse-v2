import React, { useEffect, useState } from "react";
import { buildHandle } from "../lib/social/handles";

// One flag for the whole site: the directory shuffles, so a per-handle flag
// would bring the nudge back on nearly every visit.
const STORAGE_KEY = "ff-handle-hint-seen";

type HandleHintProps = {
	/** Handle as the home server reports it: "kiwa", or "kiwa@tiggi.es". */
	acct: string;
	/** The server the account lives on; completes a bare handle. */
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
 *
 * Below `lg` there is no gutter to float in, so the note opens in the flow of
 * the card and pushes the bio down instead of covering it.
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
		if (open) dismiss();
		else setOpen(true);
	};

	const dismiss = () => {
		setOpen(false);
		if (!defaultOpen) return;
		try {
			localStorage.setItem(STORAGE_KEY, "1");
		} catch {
			/* ignore */
		}
	};

	const handleEnter = () => {
		if (defaultOpen) setVisited(true);
	};

	const handleLeave = () => {
		if (defaultOpen && visited) dismiss();
	};

	const panelVisibility = open
		? "block"
		: "hidden lg:group-hover/hint:block lg:group-focus-within/hint:block";

	return (
		<span
			className="group/hint relative block w-fit max-w-full"
			onMouseEnter={handleEnter}
			onMouseLeave={handleLeave}
		>
			<span className="flex items-center gap-1.5">
				<span className="min-w-0 break-all text-[#31dcb2] text-sm">@{buildHandle(acct, instanceDomain)}</span>
				<span
					role="button"
					tabIndex={0}
					aria-label="What does this handle mean?"
					aria-expanded={open}
					onClick={toggle}
					onKeyDown={(e) => {
						if (e.key === "Enter" || e.key === " ") toggle(e);
					}}
					className="relative flex h-4 w-4 shrink-0 cursor-pointer before:absolute before:-inset-3 items-center justify-center rounded-full border border-[#31dcb2]/60 text-[10px] font-bold leading-none text-[#31dcb2] hover:bg-[#31dcb2]/15"
				>
					i
				</span>
			</span>
			<span
				role="tooltip"
				className={`${panelVisibility} relative mt-3 mb-3 rounded-lg border border-[#31dcb2]/40 bg-[#12384b] p-3 text-left lg:absolute lg:right-full lg:top-1/2 lg:z-30 lg:my-0 lg:mr-3 lg:w-56 lg:-translate-y-1/2 lg:shadow-xl`}
			>
				<span className="absolute -top-1.5 left-6 h-3 w-3 rotate-45 border-l border-t border-[#31dcb2]/40 bg-[#12384b] lg:hidden" />
				<span className="absolute -right-1.5 top-1/2 hidden h-3 w-3 -translate-y-1/2 rotate-45 border-r border-t border-[#31dcb2]/40 bg-[#12384b] lg:block" />
				<span className="block text-sm font-bold text-[#31dcb2]">
					This is a fediverse handle
				</span>
				<span className="mt-1 block text-xs leading-relaxed text-white/80">
					On most apps you are just <strong>@name</strong>. Here, the
					last part is the server someone calls home (
					{instanceDomain}). People live on all sorts of servers and
					can still follow, reply, and hang out with you.
				</span>
				{defaultOpen && open ? (
					<button
						type="button"
						onClick={toggle}
						className="mt-1 -mb-2 py-2 text-xs font-semibold text-[#31dcb2] hover:underline lg:hidden"
					>
						Got it
					</button>
				) : null}
			</span>
		</span>
	);
}
