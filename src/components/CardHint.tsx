import { useEffect, useState, type ReactNode } from "react";

type CardHintProps = {
	/** Short bold heading inside the panel. */
	title: string;
	/** Panel body copy. */
	children: ReactNode;
	/** Which side of the card the panel opens on at `xl` and up. */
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
 * card, as its last child: it positions itself in the page gutter (to the left
 * or right) at `xl` and up, where the grid is three columns wide. On smaller
 * screens it sits at the bottom of the card, so it never covers content.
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

	const dismiss = () => {
		setOpen(false);
		try {
			localStorage.setItem(storageKey, "1");
		} catch {
			/* ignore */
		}
	};

	const handleLeave = () => {
		if (defaultOpen && visited) dismiss();
	};

	if (!open) return null;

	const sideClasses =
		side === "left" ? "xl:right-full xl:mr-3" : "xl:left-full xl:ml-3";

	return (
		<span
			className={`relative mx-4 mb-4 block rounded-lg border border-[#31dcb2]/40 bg-[#12384b] p-3 text-left xl:absolute xl:top-1/2 xl:z-30 xl:m-0 xl:w-56 xl:-translate-y-1/2 xl:shadow-xl ${sideClasses}`}
			onMouseEnter={handleEnter}
			onMouseLeave={handleLeave}
			onClick={(e) => {
				e.preventDefault();
				e.stopPropagation();
			}}
		>
			<span
				className={`absolute top-1/2 hidden h-3 w-3 -translate-y-1/2 rotate-45 border-[#31dcb2]/40 bg-[#12384b] xl:block ${
					side === "left" ? "-right-1.5 border-r border-t" : "-left-1.5 border-b border-l"
				}`}
			/>
			<span className="block text-sm font-bold text-[#31dcb2]">{title}</span>
			<span className="mt-1 block text-xs leading-relaxed text-white/80">{children}</span>
			<button
				type="button"
				onClick={dismiss}
				className="mt-1 -mb-2 py-2 text-xs font-semibold text-[#31dcb2] hover:underline"
			>
				Got it
			</button>
		</span>
	);
}
