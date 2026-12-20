import { Model } from "mongoose";
import ApiResponse from "../errors/apiResponse";
import ApiError from "../errors/apiError";
import { dayString } from "../helpers/day";
// every model is imported so it is registered before it is looked up
import Receipt from "../models/Receipt";
import Payment from "../models/Payment";
import ChecklistEntry from "../models/ChecklistEntry";
import ChecklistDeletion from "../models/ChecklistDeletion";
import HijetEntry from "../models/HijetEntry";
import Expenditure from "../models/Expenditure";
import ExpenditureCategory from "../models/ExpenditureCategory";
import MoneyBookEntry from "../models/MoneyBookEntry";
import MoneyBookCategory from "../models/MoneyBookCategory";
import MoneyBookAccount from "../models/MoneyBookAccount";
import FinanceEntry from "../models/FinanceEntry";
import SavingsGoal from "../models/SavingsGoal";
import SavingsGoalEntry from "../models/SavingsGoalEntry";
import Battery from "../models/Battery";
import BatteryMovement from "../models/BatteryMovement";
import BatterySwap from "../models/BatterySwap";
import BatteryExitForm from "../models/BatteryExitForm";
import BatteryAttendanceLog from "../models/BatteryAttendanceLog";
import BatteryClosingEntry from "../models/BatteryClosingEntry";
import Bus from "../models/Bus";
import RepairJob from "../models/RepairJob";
import Tracker from "../models/Tracker";
import TrackerReport from "../models/TrackerReport";
import TrackerUpdateEntry from "../models/TrackerUpdateEntry";
import TripPrice from "../models/TripPrice";
import InventoryItem from "../models/InventoryItem";
import StockMovement from "../models/StockMovement";
import WarehouseItem from "../models/WarehouseItem";
import WarehouseMovement from "../models/WarehouseMovement";
import PartRequest from "../models/PartRequest";
import PurchaseOrder from "../models/PurchaseOrder";
import PriceListItem from "../models/PriceListItem";
import GatePass from "../models/GatePass";
import CompanyAsset from "../models/CompanyAsset";
import Todo from "../models/Todo";
import User from "../models/User";

// The backup: every collection the console keeps, readable one page at
// a time so the browser can assemble a single file. "dated" sets follow
// the chosen range; "register" sets (buses, stock, users...) are a
// snapshot of how things stand today and always come whole.
interface BackupSet {
  key: string;
  label: string; // also the sheet name: 31 characters at most
  model: Model<any>;
  // "date" = the YYYY-MM-DD business day; "createdAt" = when it was
  // recorded; null = a register, not tied to the range
  by: "date" | "createdAt" | null;
  explode?: string; // a nested list to write one line per element
}

const SETS: BackupSet[] = [
  { key: "receipts", label: "Receipts", model: Receipt, by: "date" },
  { key: "payments", label: "Payments", model: Payment, by: "date" },
  { key: "checklist", label: "Checklist", model: ChecklistEntry, by: "date" },
  {
    key: "checklist_deleted",
    label: "Checklist deleted",
    model: ChecklistDeletion,
    by: "date",
  },
  { key: "hijet", label: "Hijet battery", model: HijetEntry, by: "date" },
  {
    key: "expenditures",
    label: "Expenditures",
    model: Expenditure,
    by: "date",
  },
  { key: "money_book", label: "Money Book", model: MoneyBookEntry, by: "date" },
  { key: "finance", label: "Finance entries", model: FinanceEntry, by: "date" },
  {
    key: "goal_entries",
    label: "Goal entries",
    model: SavingsGoalEntry,
    by: "date",
  },
  { key: "swaps", label: "Battery swaps", model: BatterySwap, by: "date" },
  {
    key: "exit_forms",
    label: "Battery exit forms",
    model: BatteryExitForm,
    by: "date",
  },
  {
    key: "attendance",
    label: "Battery attendance",
    model: BatteryAttendanceLog,
    by: "date",
    explode: "rows",
  },
  {
    key: "closing",
    label: "Battery closing",
    model: BatteryClosingEntry,
    by: "date",
  },
  { key: "gate_passes", label: "Gate passes", model: GatePass, by: "date" },
  {
    key: "tracker_reports",
    label: "Tracker reports",
    model: TrackerReport,
    by: "date",
  },
  {
    key: "tracker_updates",
    label: "Tracker updates",
    model: TrackerUpdateEntry,
    by: "createdAt",
  },
  {
    key: "battery_history",
    label: "Battery history",
    model: BatteryMovement,
    by: "createdAt",
  },
  { key: "repairs", label: "Repairs", model: RepairJob, by: "createdAt" },
  {
    key: "requests",
    label: "Part requests",
    model: PartRequest,
    by: "createdAt",
  },
  {
    key: "purchases",
    label: "Purchases",
    model: PurchaseOrder,
    by: "createdAt",
  },
  {
    key: "stock_moves",
    label: "Inventory movements",
    model: StockMovement,
    by: "createdAt",
  },
  {
    key: "warehouse_moves",
    label: "Warehouse movements",
    model: WarehouseMovement,
    by: "createdAt",
  },
  { key: "todos", label: "To-dos", model: Todo, by: "createdAt" },
  // registers: today's state, whole
  { key: "buses", label: "Buses", model: Bus, by: null },
  { key: "batteries", label: "Batteries", model: Battery, by: null },
  { key: "trackers", label: "Trackers", model: Tracker, by: null },
  { key: "inventory", label: "Inventory", model: InventoryItem, by: null },
  { key: "warehouse", label: "Warehouse", model: WarehouseItem, by: null },
  { key: "price_list", label: "Price list", model: PriceListItem, by: null },
  { key: "trip_price", label: "Trip price", model: TripPrice, by: null },
  { key: "assets", label: "Company assets", model: CompanyAsset, by: null },
  { key: "goals", label: "Savings goals", model: SavingsGoal, by: null },
  {
    key: "expenditure_categories",
    label: "Expenditure categories",
    model: ExpenditureCategory,
    by: null,
  },
  {
    key: "money_book_categories",
    label: "Money Book categories",
    model: MoneyBookCategory,
    by: null,
  },
  {
    key: "money_book_accounts",
    label: "Money Book accounts",
    model: MoneyBookAccount,
    by: null,
  },
  { key: "users", label: "Users", model: User, by: null },
];

const PAGE_SIZE = 1000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const range = (from?: string, to?: string) => {
  const end = to && DAY.test(to) ? to : dayString();
  const start = from && DAY.test(from) ? from : "2000-01-01";
  if (start > end) throw new ApiError(400, "The start date is after the end");
  return { start, end };
};

const filterFor = (set: BackupSet, start: string, end: string) => {
  if (set.by === "date") return { date: { $gte: start, $lte: end } };
  if (set.by === "createdAt") {
    return {
      createdAt: {
        // Lagos is UTC+1: the business day starts an hour before UTC's
        $gte: new Date(`${start}T00:00:00+01:00`),
        $lte: new Date(`${end}T23:59:59.999+01:00`),
      },
    };
  }
  return {};
};

// GET /api/backup/manifest?from=&to=: what the backup will contain
export const getBackupManifestService = async (from?: string, to?: string) => {
  const { start, end } = range(from, to);
  const counts = await Promise.all(
    SETS.map((s) => s.model.countDocuments(filterFor(s, start, end))),
  );
  return new ApiResponse(200, "Backup manifest retrieved successfully", {
    from: start,
    to: end,
    pageSize: PAGE_SIZE,
    sets: SETS.map((s, i) => ({
      key: s.key,
      label: s.label,
      dated: s.by !== null,
      count: counts[i],
    })),
  });
};

// GET /api/backup/data/:key?from=&to=&page=: one page of one set, as
// plain records. Passwords are never selected; ids stay so records can
// be tied back together.
export const getBackupPageService = async (
  key: string,
  from?: string,
  to?: string,
  rawPage?: string,
) => {
  const set = SETS.find((s) => s.key === key);
  if (!set) throw new ApiError(404, "Unknown backup set");
  const { start, end } = range(from, to);
  const page = Math.max(1, Number(rawPage) || 1);

  const docs = await set.model
    .find(filterFor(set, start, end))
    .sort({ _id: 1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .select("-__v -password")
    .lean();

  // a nested list (attendance rows) becomes one line per element, each
  // carrying its parent's own fields
  let rows: Record<string, unknown>[] = docs as Record<string, unknown>[];
  if (set.explode) {
    const field = set.explode;
    rows = [];
    for (const doc of docs as Record<string, any>[]) {
      const { [field]: list, ...parent } = doc;
      const items = Array.isArray(list) ? list : [];
      if (items.length === 0) rows.push(parent);
      for (const item of items) rows.push({ ...parent, ...item });
    }
  }

  return new ApiResponse(200, "Backup page retrieved successfully", {
    key: set.key,
    page,
    hasMore: docs.length === PAGE_SIZE,
    rows,
  });
};
