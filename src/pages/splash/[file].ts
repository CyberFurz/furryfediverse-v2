import type { APIRoute } from "astro";
import fs from "node:fs/promises";
import path from "node:path";
import { isAdmin } from "@/lib/api-helpers";
import { isLivePack } from "@/lib/packs/revisions";
import { SPLASH_DIR } from "@/lib/packs/splash-image";
import { prisma } from "@/lib/prisma";

export const prerender = false;

/**
 * Serves generated/uploaded splash images from the persistent storage volume.
 * Images of packs that are not live are for their owner and admins only.
 */
export const GET: APIRoute = async ({ params, locals }) => {
	const file = params.file ?? "";
	// Only allow simple `{slug}.png` names; blocks path traversal.
	if (!/^[A-Za-z0-9._-]+\.png$/.test(file) || file.includes("..")) {
		return new Response("Not found", { status: 404 });
	}

	try {
		const pack = await prisma.starterPack.findFirst({
			where: { slug: file.slice(0, -".png".length), deletedAt: null },
			select: { status: true, publishedAt: true, createdById: true },
		});
		if (!pack) return new Response("Not found", { status: 404 });
		const live = isLivePack(pack);
		const viewer = locals.user;
		if (!live && !(viewer && (viewer.id === pack.createdById || isAdmin(viewer)))) {
			return new Response("Not found", { status: 404 });
		}

		const data = await fs.readFile(path.join(SPLASH_DIR, file));
		return new Response(new Uint8Array(data), {
			headers: {
				"Content-Type": "image/png",
				"Cache-Control": live ? "public, max-age=300, must-revalidate" : "private, no-store",
			},
		});
	} catch {
		return new Response("Not found", { status: 404 });
	}
};
