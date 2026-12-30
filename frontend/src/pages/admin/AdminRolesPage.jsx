import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Plus, ShieldCheck, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  Input,
  SelectDropdown,
} from '../../components/common/index.js';
import {
  useCreateAdminStaffMutation,
  useGetAdminStaffQuery,
  useGetRolePermissionsQuery,
  useUpdateAdminStaffRoleMutation,
  useUpdateRolePermissionsMutation,
} from '../../features/admin/adminApi.js';
import { selectCurrentUser } from '../../features/auth/authSlice.js';

export default function AdminRolesPage() {
  const currentUser = useSelector(selectCurrentUser);
  const isSuperAdmin = currentUser?.role === 'superadmin';
  const [tab, setTab] = useState('matrix');
  const [selectedRole, setSelectedRole] = useState('order_manager');
  const [matrix, setMatrix] = useState({});
  const [addStaffOpen, setAddStaffOpen] = useState(false);
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'order_manager',
  });

  const { data: permData, isLoading: loadingPerms } = useGetRolePermissionsQuery();
  const { data: staffData, isLoading: loadingStaff } = useGetAdminStaffQuery(undefined, {
    skip: !isSuperAdmin || tab !== 'staff',
  });

  const [updatePermissions, { isLoading: savingPerms }] = useUpdateRolePermissionsMutation();
  const [createStaff, { isLoading: creatingStaff }] = useCreateAdminStaffMutation();
  const [updateStaffRole] = useUpdateAdminStaffRoleMutation();

  const roles = permData?.data?.roles || [];
  const modules = permData?.data?.modules || [];
  const actions = permData?.data?.actions || [];
  const staff = staffData?.data?.staff || [];

  useEffect(() => {
    if (permData?.data?.rolePermissions) {
      setMatrix(permData.data.rolePermissions);
    }
  }, [permData]);

  const roleMatrix = matrix[selectedRole] || {};

  const togglePerm = (moduleKey, actionKey) => {
    if (!isSuperAdmin || selectedRole === 'superadmin') return;
    setMatrix((prev) => {
      const currentRole = prev[selectedRole] || {};
      const currentMod = currentRole[moduleKey] || {};
      return {
        ...prev,
        [selectedRole]: {
          ...currentRole,
          [moduleKey]: {
            ...currentMod,
            [actionKey]: !currentMod[actionKey],
          },
        },
      };
    });
  };

  const handleSaveMatrix = async () => {
    try {
      await updatePermissions(matrix).unwrap();
      toast.success('Role permissions saved');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save permissions');
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      await createStaff(staffForm).unwrap();
      toast.success('Staff account created');
      setAddStaffOpen(false);
      setStaffForm({ name: '', email: '', phone: '', password: '', role: 'order_manager' });
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to create staff account');
    }
  };

  const handleRoleChange = async (staffId, newRole) => {
    try {
      await updateStaffRole({ id: staffId, role: newRole }).unwrap();
      toast.success('Staff role updated');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update role');
    }
  };

  const staffColumns = [
    {
      key: 'name',
      header: 'Staff Member',
      render: (s) => (
        <div>
          <p className="font-semibold text-espresso-900">{s.name}</p>
          <p className="text-xs text-espresso-600">{s.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Assigned Role',
      render: (s) => (
        <div className="w-52">
          <SelectDropdown
            value={s.role}
            onChange={(e) => handleRoleChange(s._id, e.target.value)}
            options={roles.map((r) => ({ value: r.key, label: r.label }))}
          />
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => (
        <Badge variant={s.isActive !== false ? 'sage' : 'danger'}>
          {s.isActive !== false ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <SeoHead title="Roles & Permissions — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">
            Admin Roles &amp; Permissions
          </h1>
          <p className="mt-1 text-sm text-espresso-700">
            Configure module-wise RBAC permissions for Super Admin and specialized managers.
          </p>
        </div>

        {isSuperAdmin && tab === 'matrix' && (
          <Button variant="primary" size="sm" isLoading={savingPerms} onClick={handleSaveMatrix}>
            Save Permissions Matrix
          </Button>
        )}
        {isSuperAdmin && tab === 'staff' && (
          <Button variant="primary" size="sm" onClick={() => setAddStaffOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Staff User
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-beige-200">
        <button
          type="button"
          onClick={() => setTab('matrix')}
          className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
            tab === 'matrix'
              ? 'border-espresso-900 text-espresso-900'
              : 'border-transparent text-espresso-600 hover:text-espresso-900'
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          Permissions Matrix
        </button>
        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setTab('staff')}
            className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
              tab === 'staff'
                ? 'border-espresso-900 text-espresso-900'
                : 'border-transparent text-espresso-600 hover:text-espresso-900'
            }`}
          >
            <Users className="h-4 w-4" />
            Staff Accounts
          </button>
        )}
      </div>

      {tab === 'matrix' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-beige-200 bg-white p-3">
            <div className="w-64">
              <SelectDropdown
                label="Configure Role"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                options={roles.map((r) => ({ value: r.key, label: r.label }))}
              />
            </div>
            {!isSuperAdmin && (
              <p className="text-xs text-amber-800">
                View-only mode. Only Super Admin can modify role permissions.
              </p>
            )}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-beige-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-beige-200 bg-beige-50/70 uppercase tracking-wider text-espresso-700">
                <tr>
                  <th className="px-4 py-3">Module</th>
                  {actions.map((act) => (
                    <th key={act} className="px-4 py-3 text-center">
                      {act}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-100">
                {loadingPerms ? (
                  <tr>
                    <td colSpan={actions.length + 1} className="px-4 py-8 text-center">
                      Loading permissions...
                    </td>
                  </tr>
                ) : (
                  modules.map((mod) => (
                    <tr key={mod.key} className="hover:bg-beige-50/40">
                      <td className="px-4 py-3 font-semibold text-espresso-900">{mod.label}</td>
                      {actions.map((act) => (
                        <td key={act} className="px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={Boolean(roleMatrix[mod.key]?.[act])}
                            disabled={!isSuperAdmin || selectedRole === 'superadmin'}
                            onChange={() => togglePerm(mod.key, act)}
                            className="h-4 w-4 rounded border-beige-300"
                          />
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <DataTable
          columns={staffColumns}
          data={staff}
          isLoading={loadingStaff}
          emptyTitle="No staff users found"
        />
      )}

      <Dialog
        open={addStaffOpen}
        onClose={() => setAddStaffOpen(false)}
        title="Add Admin Staff Member"
      >
        <form onSubmit={handleCreateStaff} className="space-y-3">
          <Input
            label="Full Name"
            value={staffForm.name}
            onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
            required
          />
          <Input
            label="Email"
            type="email"
            value={staffForm.email}
            onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
            required
          />
          <Input
            label="Password"
            type="password"
            value={staffForm.password}
            onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
            required
          />
          <SelectDropdown
            label="Assign Role"
            value={staffForm.role}
            onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
            options={roles.map((r) => ({ value: r.key, label: r.label }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAddStaffOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={creatingStaff}>
              Create Staff
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
