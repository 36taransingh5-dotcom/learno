import { dashboardCsv, FacilitatorError, getFacilitator, groupDashboard } from "@/lib/facilitator/service";

/** CSV export of the group grid and results (FR12). RLS limits it to the facilitator's own group. */
export async function GET(_request: Request, ctx: RouteContext<"/facilitator/groups/[id]/export.csv">) {
  const { id } = await ctx.params;
  const f = await getFacilitator();
  if (!f) return new Response("Sign in first.", { status: 401 });
  try {
    const d = await groupDashboard(f.db, id);
    const filename = `learno-${d.group.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase().slice(0, 40) || "group"}.csv`;
    return new Response("\uFEFF" + dashboardCsv(d), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof FacilitatorError) return new Response("Not found.", { status: 404 });
    throw error;
  }
}
