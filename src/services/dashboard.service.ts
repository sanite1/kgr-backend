import ApiResponse from "../errors/apiResponse";
import logger from "../config/logger";
import Bus from "../models/Bus";
import InventoryItem from "../models/InventoryItem";
import RepairJob from "../models/RepairJob";
import PartRequest from "../models/PartRequest";
import GatePass from "../models/GatePass";
import Todo from "../models/Todo";
import { MANAGERS } from "../config/roles";
import { effectiveAccess, ModuleKey } from "../config/access";
import { IUser } from "../interfaces/user.interface";
import { UserRole } from "../interfaces/helper.interface";
import {
  getReceiptSummaryService,
  getOutstandingSummaryService,
  getReceiptSeriesService,
} from "./receipt.service";
import {
  getBatterySummaryService,
  getIdleBatteriesService,
} from "./battery.service";
import { getChecklistService } from "./checklist.service";
import {
  getFinanceOverviewService,
  getFinanceSeriesService,
} from "./finance.service";
import { scopeFilter } from "./gatePass.service";
import { viewFilter } from "./todo.service";

// GET /api/dashboard: everything the console's home page shows, in ONE
// request. The page used to fire a dozen calls at once, and on
// serverless each could boot its own instance. Every section follows
// the same role and tab-access rule as the route it replaces; a section
// the user may not see is simply null. One failing section never takes
// the page down with it.
export const getDashboardService = async (user: IUser) => {
  const role = user.role as UserRole;
  const id = String(user._id);
  const allowed = effectiveAccess(user);
  const can = (m: ModuleKey) => allowed.includes(m);

  const isAdmin = role === "admin";
  const isManager = MANAGERS.includes(role);
  const isCashier = role === "cashier";
  const isStore = role === "storekeeper";
  const isSecurity = role === "security";
  const showMoney = isManager || isCashier;
  const showOps = isManager || isStore;
  const canFinance = isAdmin && can("finance");

  const section = async <T>(
    name: string,
    on: boolean,
    run: () => Promise<T>,
  ): Promise<T | null> => {
    if (!on) return null;
    try {
      return await run();
    } catch (error) {
      logger.error(`Dashboard section ${name} failed`, {
        message: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  };

  const [
    summary,
    outstanding,
    activeBuses,
    lowStock,
    batterySummary,
    openRepairs,
    pendingRequests,
    approvedPasses,
    sheetTotals,
    idle,
    todoAttention,
    receiptSeries,
    financeSeries,
    financeOverview,
  ] = await Promise.all([
    section(
      "summary",
      showMoney,
      async () => (await getReceiptSummaryService({}, { id, role })).data,
    ),
    section(
      "outstanding",
      isManager,
      async () => (await getOutstandingSummaryService()).data,
    ),
    section("buses", isManager, () => Bus.countDocuments({ isActive: true })),
    section("lowStock", showOps, () =>
      InventoryItem.countDocuments({
        isActive: true,
        $expr: { $lte: ["$quantityOnHand", "$minLevel"] },
      }),
    ),
    section(
      "batteries",
      showOps,
      async () => (await getBatterySummaryService()).data,
    ),
    section("repairs", showOps && can("repairs"), () =>
      RepairJob.countDocuments({ status: "open" }),
    ),
    section("requests", showOps && can("requests"), () =>
      PartRequest.countDocuments({ status: "pending" }),
    ),
    section("gatePasses", isSecurity && can("gate_pass"), () =>
      GatePass.countDocuments({
        ...scopeFilter({ id, role }),
        status: "approved",
      }),
    ),
    section("checklist", isSecurity && can("checklists"), async () => {
      const sheet = await getChecklistService(
        { kind: "security" } as any,
        role,
      );
      return (sheet.data as any)?.totals ?? null;
    }),
    section("idle", isManager, async () => {
      const data = (await getIdleBatteriesService()).data as any;
      return {
        count: data?.count ?? 0,
        snoozedCount: data?.snoozedCount ?? 0,
      };
    }),
    section("todos", isManager && can("todos"), () =>
      Todo.countDocuments(viewFilter("attention")),
    ),
    section(
      "receiptSeries",
      isAdmin,
      async () => (await getReceiptSeriesService("daily")).data,
    ),
    section(
      "financeSeries",
      canFinance,
      async () => (await getFinanceSeriesService("monthly", id)).data,
    ),
    section(
      "financeOverview",
      canFinance,
      async () => (await getFinanceOverviewService(id)).data,
    ),
  ]);

  return new ApiResponse(200, "Dashboard retrieved successfully", {
    summary,
    outstanding,
    activeBuses,
    lowStock,
    batterySummary,
    openRepairs,
    pendingRequests,
    approvedPasses,
    sheetTotals,
    idle,
    todoAttention,
    receiptSeries,
    financeSeries,
    financeOverview,
  });
};
