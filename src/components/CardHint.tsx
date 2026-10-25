import { useEffect, useState, type ReactNode } from "react";

type CardHintProps = {
	/** Short bold heading inside the panel. */
	title: string;
	/** Panel body copy. */
	children: ReactNode;
	/** Which side of the card the panel opens on at `lg` and up. */
	side?: "left" | "right";
	/** localStorage key so the "seen" flag persists across visits. */
	storageKey: string;
	/**
	 * Onboarding mode: start visible and stay visible until the visitor has
	 * hovered it once. After that it is "seen" and hides on mouse-out (and on
	 * later visits). Same pattern as `HandleHint`.
	 */
	defaultOpen?: boolean;
};

/**
 * A one-time side popup attached to a card. Render it inside a `relative`
 * card; it positions itself in the page gutter (to the left or right) at
 * `lg` and up, and below the card on smaller screens.
 */
export default function CardHint({
	title,
	children,
	side = "right",
	storageKey,
	defaultOpen = false,
}: CardHintProps) {
	const [open, setOpen] = useState(defaultOpen);
	const [visited, setVisited] = useState(false);

	useEffect(() => {
		if (!defaultOpen) return;
		try {
			if (localStorage.getItem(storageKey)) setOpen(false);
		} catch {
			/* storage unavailable */
		}
	}, [defaultOpen, storageKey]);

	const handleEnter = () => {
		if (defaultOpen) setVisited(true);
	};

	const handleLeave = () => {
		if (defaultOpen && visited) {
			setOpen(false);
			try {
				localStorage.setItem(storageKey, "1");
			} catch {
				/* ignore */
			}
		}
	};

	const visibility = open
		? "block"
		: "hidden group-hover/cardhint:block group-focus-within/cardhint:block";

	const sideClasses =
		side === "left" ? "lg:left-auto lg:right-full lg:mr-3" : "lg:left-full lg:ml-3";

	return (
		<span
			className={`${visibility} group/cardhint absolute left-0 top-full z-30 mt-2 w-56 rounded-lg border border-[#31dcb2]/40 bg-[#12384b] p-3 text-left shadow-xl lg:top-1/2 lg:mt-0 lg:-translate-y-1/2 ${sideClasses}`}
			onMouseEnter={handleEnter}
			onMouseLeave={handleLeave}
			onClick={(e) => {
				e.preventDefault();
				e.stopPropagation();
			}}
		>
			<span className="absolute -top-1.5 left-6 h-3 w-3 rotate-45 border-l border-t border-[#31dcb2]/40 bg-[#12384b] lg:hidden" />
			<span
				className={`absolute top-1/2 hidden h-3 w-3 -translate-y-1/2 rotate-45 border-[#31dcb2]/40 bg-[#12384b] lg:block ${
					side === "left" ? "-right-1.5 border-r border-t" : "-left-1.5 border-b border-l"
				}`}
			/>
			<span className="block text-sm font-bold text-[#31dcb2]">{title}</span>
			<span className="mt-1 block text-xs leading-relaxed text-white/80">{children}</span>
		</span>
	);
}
