import { superAdminsAfterChange } from "../role-rules"

const base = {
  assignments: [
    { user_id: "user_1", role_id: "role_super" },
    { user_id: "user_gone", role_id: "role_super" },
    { user_id: "user_2", role_id: "role_viewer" },
  ],
  super_admin_role_ids: ["role_super"],
  existing_user_ids: ["user_1", "user_2"],
}

describe("superAdminsAfterChange", () => {
  it("counts the last Super Admin dropping their role as none", () => {
    expect(
      superAdminsAfterChange({ ...base, user_id: "user_1", next_role_ids: [] })
    ).toBe(0)
  })

  it("ignores rows for deleted users", () => {
    expect(
      superAdminsAfterChange({
        ...base,
        user_id: "user_1",
        next_role_ids: ["role_viewer"],
      })
    ).toBe(0)
  })

  it("counts a promotion", () => {
    expect(
      superAdminsAfterChange({
        ...base,
        user_id: "user_2",
        next_role_ids: ["role_super"],
      })
    ).toBe(2)
  })
})
