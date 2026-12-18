import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "./supabase.js";

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

type SeedRole = "admin" | "manager" | "employee";

interface SeedUser {
  email: string;
  name: string;
  password: string;
  role: SeedRole;
  startHour: number;
}

const users: SeedUser[] = [
  { email: "admin@example.com", name: "Admin User", password: "Admin@12345", role: "admin", startHour: 7 },
  { email: "manager@example.com", name: "Manager User", password: "Manager@12345", role: "manager", startHour: 7 },
  { email: "sara@example.com", name: "Sara Hassan", password: "Employee@12345", role: "employee", startHour: 6 },
  { email: "omar@example.com", name: "Omar Khaled", password: "Employee@12345", role: "employee", startHour: 6 },
  { email: "mona@example.com", name: "Mona Adel", password: "Employee@12345", role: "employee", startHour: 7 },
  { email: "youssef@example.com", name: "Youssef Ali", password: "Employee@12345", role: "employee", startHour: 8 },
  { email: "nour@example.com", name: "Nour Ibrahim", password: "Employee@12345", role: "employee", startHour: 8 },
];

function check(label: string, res: { error: { message: string } | null }) {
  if (res.error) throw new Error(label + ": " + res.error.message);
}

// Creates the user if missing, resets the password and sets name and role
async function ensureUser(u: SeedUser): Promise<string> {
  const { data: list, error: listError } = await supabaseAdmin.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listError) throw listError;

  let id = list.users.find((x) => x.email === u.email)?.id;
  if (id) {
    const { error } = await supabaseAdmin.auth.admin.updateUserById(id, { password: u.password });
    if (error) throw error;
  } else {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: u.email,
      password: u.password,
      email_confirm: true,
      user_metadata: { name: u.name },
    });
    if (error || !data.user) throw error ?? new Error("createUser failed for " + u.email);
    id = data.user.id;
  }

  check(
    "profile " + u.email,
    await supabaseAdmin.from("profiles").update({ name: u.name, role: u.role }).eq("id", id)
  );
  return id;
}

async function main() {
  const ids = new Map<string, string>();
  for (const u of users) ids.set(u.email, await ensureUser(u));

  const adminId = ids.get("admin@example.com")!;
  const managerId = ids.get("manager@example.com")!;
  const seedIds = [...ids.values()];

  // wipe the old seed data of these users so the script can run again
  const { data: old, error: oldError } = await supabaseAdmin
    .from("time_entries")
    .select("id")
    .in("user_id", seedIds);
  if (oldError) throw oldError;
  const oldIds = (old ?? []).map((r) => r.id as string);
  if (oldIds.length > 0) {
    check("delete breaks", await supabaseAdmin.from("breaks").delete().in("time_entry_id", oldIds));
  }
  check("delete entries", await supabaseAdmin.from("time_entries").delete().in("user_id", seedIds));
  check("delete shifts", await supabaseAdmin.from("shifts").delete().in("user_id", seedIds));

  const now = new Date();
  const todayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const employees = users.filter((u) => u.role === "employee");

  const shifts: Record<string, unknown>[] = [];
  const entries: Record<string, unknown>[] = [];
  const breaks: Record<string, unknown>[] = [];

  employees.forEach((emp, e) => {
    const userId = ids.get(emp.email)!;

    for (let day = -10; day <= 3; day++) {
      // one day off per week for each employee
      if ((day + e) % 7 === 0) continue;

      // today's shift starts 3 hours ago so "clocked in now" always makes sense
      const start =
        day === 0
          ? Math.floor((now.getTime() - 3 * HOUR) / HOUR) * HOUR
          : todayStart + day * DAY + emp.startHour * HOUR;
      const end = start + 8 * HOUR;
      const shiftId = randomUUID();

      shifts.push({
        id: shiftId,
        user_id: userId,
        planned_start: new Date(start).toISOString(),
        planned_end: new Date(end).toISOString(),
        location: e % 2 === 0 ? "Main office" : "Branch 2",
        status: "scheduled",
      });

      if (day > 0) continue;

      const pick = Math.abs(day * 31 + e * 17 + 5);
      const entryId = randomUUID();

      // today: first three employees are clocked in, one of them late
      if (day === 0) {
        if (e > 2) continue;
        const lateMin = e === 1 ? 25 : e === 0 ? 2 : 0;
        const clockIn = start + lateMin * MIN;
        entries.push({
          id: entryId,
          user_id: userId,
          shift_id: shiftId,
          clock_in: new Date(clockIn).toISOString(),
          clock_out: null,
          status: "pending",
        });
        if (e === 2) {
          breaks.push({
            id: randomUUID(),
            time_entry_id: entryId,
            start_at: new Date(now.getTime() - 10 * MIN).toISOString(),
            end_at: null,
          });
        }
        continue;
      }

      const lateMin = pick % 5 === 0 ? 10 + (pick % 20) : pick % 7;
      const overtimeMin = pick % 3 === 0 ? 45 + (pick % 4) * 20 : 0;
      const clockIn = start + lateMin * MIN;
      const clockOut = end + overtimeMin * MIN;

      const entry: Record<string, unknown> = {
        id: entryId,
        user_id: userId,
        shift_id: shiftId,
        clock_in: new Date(clockIn).toISOString(),
        clock_out: new Date(clockOut).toISOString(),
        status: "pending",
      };

      if (pick % 11 === 0) {
        entry.status = "corrected";
        entry.corrected_by = managerId;
        entry.correction_note = "Forgot to clock out on time, fixed by manager";
      } else if (day < -6) {
        entry.status = "approved";
        entry.approved_by = adminId;
        entry.approved_at = new Date(clockOut + 12 * HOUR).toISOString();
      }
      entries.push(entry);

      // some days have no break, so the app shows a break warning
      if (pick % 4 !== 0) {
        const breakMin = overtimeMin >= 60 ? 45 : 30;
        const breakStart = clockIn + 4 * HOUR;
        breaks.push({
          id: randomUUID(),
          time_entry_id: entryId,
          start_at: new Date(breakStart).toISOString(),
          end_at: new Date(breakStart + breakMin * MIN).toISOString(),
        });
      }
    }
  });

  check("insert shifts", await supabaseAdmin.from("shifts").insert(shifts));
  check("insert entries", await supabaseAdmin.from("time_entries").insert(entries));
  check("insert breaks", await supabaseAdmin.from("breaks").insert(breaks));

  console.log("seed done");
  console.log("users:", users.length, "shifts:", shifts.length, "entries:", entries.length, "breaks:", breaks.length);
}

main().catch((err) => {
  console.error("seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});