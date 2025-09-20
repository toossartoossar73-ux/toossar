import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Filter, Edit, Trash2, Key, ToggleLeft, ToggleRight, RefreshCw } from 'lucide-react';
// import { generateUsers } from '../../lib/faker';
import { User } from '../../types';
import Modal from '../common/Modal';
import { createUser, fetchUsers } from '../../lib/api';
import toast from 'react-hot-toast';

const roles: User['role'][] = ['Administrateur', 'Manager', 'Vendeur', 'Caissier'];
const PERMISSIONS = ['sales','purchases','customers','suppliers','products','stock','reports','pos'];

const UsersModule: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]); // سيتم الجلب من API
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [password, setPassword] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [form, setForm] = useState<Pick<User, 'name' | 'email' | 'role' | 'status'>>({
    name: '',
    email: '',
    role: 'Vendeur',
    status: 'Actif',
  });

  const loadUsers = async () => {
    try {
      toast.loading('Chargement des utilisateurs...', { id: 'loadUsers' });
      const data = await fetchUsers();
      setUsers(data as any);
      toast.success(`${data.length} utilisateurs chargés`, { id: 'loadUsers' });
    } catch (e) { 
      console.error('Error loading users:', e);
      toast.error('Échec du chargement des utilisateurs', { id: 'loadUsers' });
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const getRoleColor = (role: User['role']) => {
    if (role === 'Administrateur') return 'bg-red-100 text-red-800';
    if (role === 'Manager') return 'bg-purple-100 text-purple-800';
    if (role === 'Vendeur') return 'bg-blue-100 text-blue-800';
    return 'bg-green-100 text-green-800';
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }, [users, search]);

  const resetForm = () => {
    setForm({ name: '', email: '', role: 'Vendeur', status: 'Actif' });
    setPassword('');
    setSelectedPerms([]);
    setEditingUser(null);
  };

  const togglePerm = (p: string) => {
    setSelectedPerms(prev => prev.includes(p) ? prev.filter(x=>x!==p) : [...prev, p]);
  };

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation des données
    if (!form.name.trim()) {
      toast.error('Le nom est requis');
      return;
    }
    
    if (!form.email.trim()) {
      toast.error('L\'email est requis');
      return;
    }
    
    if (!password || password.length < 6) {
      toast.error('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }
    
    // Validation email basique
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email.trim())) {
      toast.error('Format d\'email invalide');
      return;
    }

    // Default permissions by role if none picked
    let perms = selectedPerms;
    if (perms.length === 0) {
      if (form.role === 'Administrateur') perms = ['all'];
      else if (form.role === 'Manager') perms = ['sales','purchases','customers','suppliers','products','stock','reports'];
      else if (form.role === 'Vendeur') perms = ['sales','customers','products','stock'];
      else if (form.role === 'Caissier') perms = ['pos'];
    }

    try {
      const saved = await createUser({
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        status: form.status,
        password,
        permissions: perms,
      });
      const newUser: User = {
        id: saved.id,
        name: saved.name,
        email: saved.email,
        role: (saved.role as any) || form.role,
        status: (saved.status as any) || form.status,
        permissions: (saved.permissions as any) || perms,
      };
      setUsers((prev) => [newUser, ...prev]);
      setIsAddOpen(false);
      resetForm();
      toast.success('Utilisateur ajouté avec succès');
    } catch (err) {
      console.error('Error creating user:', err);
      toast.error('Échec de l\'ajout de l\'utilisateur');
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer l'utilisateur "${userName}" ?`)) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:5001/users/${userId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setUsers(prev => prev.filter(user => user.id !== userId));
        toast.success(`Utilisateur "${userName}" supprimé avec succès`);
      } else {
        const error = await response.json();
        toast.error(`Échec de la suppression: ${error.error}`);
      }
    } catch (err) {
      console.error('Error deleting user:', err);
      toast.error('Échec de la suppression de l\'utilisateur');
    }
  };

  const handleUpdatePermissions = async (userId: string, userName: string) => {
    // Pour l'instant, on met à jour automatiquement les permissions Caissier
    const newPermissions = ['pos'];
    
    if (!confirm(`Mettre à jour les permissions de "${userName}" pour inclure: ${newPermissions.join(', ')} ?`)) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:5001/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          permissions: newPermissions
        })
      });

      if (response.ok) {
        setUsers(prev => prev.map(user => 
          user.id === userId 
            ? { ...user, permissions: newPermissions }
            : user
        ));
        toast.success(`Permissions de "${userName}" mises à jour avec succès`);
      } else {
        const error = await response.json();
        toast.error(`Échec de la mise à jour: ${error.error}`);
      }
    } catch (err) {
      console.error('Error updating permissions:', err);
      toast.error('Échec de la mise à jour des permissions');
    }
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setForm({
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    });
    setSelectedPerms(user.permissions || []);
    setPassword(''); // Ne pas afficher le mot de passe actuel
    setIsEditOpen(true);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editingUser) return;
    
    // Validation des données
    if (!form.name.trim()) {
      toast.error('Le nom est requis');
      return;
    }
    
    if (!form.email.trim()) {
      toast.error('L\'email est requis');
      return;
    }
    
    // Validation email basique
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email.trim())) {
      toast.error('Format d\'email invalide');
      return;
    }

    // Default permissions by role if none picked
    let perms = selectedPerms;
    if (perms.length === 0) {
      if (form.role === 'Administrateur') perms = ['all'];
      else if (form.role === 'Manager') perms = ['sales','purchases','customers','suppliers','products','stock','reports'];
      else if (form.role === 'Vendeur') perms = ['sales','customers','products','stock'];
      else if (form.role === 'Caissier') perms = ['pos'];
    }

    try {
      const updateData: any = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        status: form.status,
        permissions: perms,
      };

      // Ajouter le mot de passe seulement s'il a été saisi
      if (password.trim()) {
        if (password.length < 6) {
          toast.error('Le mot de passe doit contenir au moins 6 caractères');
          return;
        }
        updateData.password = password;
      }

      const response = await fetch(`http://localhost:5001/users/${editingUser.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData)
      });

      if (response.ok) {
        const updatedUser = await response.json();
        setUsers(prev => prev.map(user => 
          user.id === editingUser.id 
            ? { ...user, ...updatedUser }
            : user
        ));
        setIsEditOpen(false);
        resetForm();
        toast.success(`Utilisateur "${form.name}" modifié avec succès`);
      } else {
        const error = await response.json();
        toast.error(`Échec de la modification: ${error.error}`);
      }
    } catch (err) {
      console.error('Error updating user:', err);
      toast.error('Échec de la modification de l\'utilisateur');
    }
  };

  return (
    <div className="p-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Gestion des Utilisateurs</h2>
        <p className="text-gray-600">Gérez les accès et les permissions de votre équipe</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-4 rounded-lg shadow-sm border mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAddOpen(true)}
              className="bg-violet-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-violet-700"
            >
              <Plus className="w-4 h-4" /><span>Nouvel Utilisateur</span>
            </button>
            <button
              onClick={loadUsers}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-blue-700"
              title="Actualiser les utilisateurs depuis la base de données"
            >
              <RefreshCw className="w-4 h-4" /><span>Actualiser</span>
            </button>
          </div>
          <div className="flex items-center space-x-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher un utilisateur..."
                className="pl-10 pr-4 py-2 border rounded-lg focus:ring-violet-500"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button className="p-2 border rounded-lg hover:bg-gray-50"><Filter className="w-4 h-4 text-gray-600" /></button>
          </div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="p-3 border-b bg-gray-50 flex items-center justify-between">
          <h3 className="font-medium text-gray-700">Liste des Utilisateurs ({filtered.length})</h3>
          <button
            onClick={loadUsers}
            className="text-blue-600 hover:text-blue-800 flex items-center gap-1 text-sm"
            title="Actualiser la liste"
          >
            <RefreshCw className="w-4 h-4" />
            Actualiser
          </button>
        </div>
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Nom</th>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Rôle</th>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filtered.map((user, index) => (
              <motion.tr key={user.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.03 }} className="hover:bg-gray-50">
                <td className="p-3 font-medium text-gray-800">{user.name}</td>
                <td className="p-3 text-sm text-gray-600">{user.email}</td>
                <td className="p-3"><span className={`px-2 py-1 text-xs font-medium rounded-full ${getRoleColor(user.role)}`}>{user.role}</span></td>
                <td className="p-3">
                  <span className={`inline-flex items-center space-x-1 px-2 py-1 text-xs font-medium rounded-full ${user.status === 'Actif' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                    {user.status === 'Actif' ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                    <span>{user.status}</span>
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex space-x-2">
                    <button 
                      onClick={() => handleEditUser(user)}
                      className="text-yellow-600 p-1 hover:text-yellow-800" 
                      title="Modifier"
                    >
                      <Edit className="w-4 h-4"/>
                    </button>
                    <button 
                      onClick={() => handleUpdatePermissions(user.id, user.name)}
                      className="text-blue-600 p-1 hover:text-blue-800" 
                      title="Gérer permissions"
                    >
                      <Key className="w-4 h-4"/>
                    </button>
                    <button 
                      onClick={() => handleDeleteUser(user.id, user.name)}
                      className="text-red-600 p-1 hover:text-red-800" 
                      title="Supprimer"
                    >
                      <Trash2 className="w-4 h-4"/>
                    </button>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </motion.div>

      {/* Add User Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Nouvel Utilisateur">
        <form onSubmit={onAdd} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nom complet</label>
              <input
                className="w-full border rounded px-3 py-2"
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                placeholder="Prénom et nom"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                className="w-full border rounded px-3 py-2"
                value={form.email}
                onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
                placeholder="exemple@email.com"
                required
              />
              <p className="text-xs text-gray-500 mt-1">L'email doit être unique</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe</label>
              <input
                type="password"
                className="w-full border rounded px-3 py-2"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 caractères"
                minLength={6}
                required
              />
              <p className="text-xs text-gray-500 mt-1">Le mot de passe sera chiffré automatiquement</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rôle</label>
              <select
                className="w-full border rounded px-3 py-2"
                value={form.role}
                onChange={(e) => setForm((s) => ({ ...s, role: e.target.value as User['role'] }))}
              >
                {roles.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
              <select
                className="w-full border rounded px-3 py-2"
                value={form.status}
                onChange={(e) => setForm((s) => ({ ...s, status: e.target.value as User['status'] }))}
              >
                <option value="Actif">Actif</option>
                <option value="Inactif">Inactif</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Permissions</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {PERMISSIONS.map(p => (
                <label key={p} className="inline-flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={selectedPerms.includes(p)} onChange={() => togglePerm(p)} />
                  <span className="capitalize">{p}</span>
                </label>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-1">Si aucune permission n'est cochée, des permissions par défaut seront déduites du rôle.</p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={() => setIsAddOpen(false)} className="px-4 py-2 rounded border">Annuler</button>
            <button type="submit" className="px-4 py-2 rounded bg-violet-600 hover:bg-violet-700 text-white">Ajouter</button>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title={`Modifier l'utilisateur: ${editingUser?.name || ''}`}>
        <form onSubmit={handleUpdateUser} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nom complet</label>
              <input
                className="w-full border rounded px-3 py-2"
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                placeholder="Prénom et nom"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                className="w-full border rounded px-3 py-2"
                value={form.email}
                onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
                placeholder="exemple@email.com"
                required
              />
              <p className="text-xs text-gray-500 mt-1">L'email doit être unique</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nouveau mot de passe (optionnel)</label>
              <input
                type="password"
                className="w-full border rounded px-3 py-2"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Laisser vide pour ne pas changer"
                minLength={6}
              />
              <p className="text-xs text-gray-500 mt-1">Laissez vide pour conserver le mot de passe actuel</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rôle</label>
              <select
                className="w-full border rounded px-3 py-2"
                value={form.role}
                onChange={(e) => setForm((s) => ({ ...s, role: e.target.value as User['role'] }))}
              >
                {roles.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
              <select
                className="w-full border rounded px-3 py-2"
                value={form.status}
                onChange={(e) => setForm((s) => ({ ...s, status: e.target.value as User['status'] }))}
              >
                <option value="Actif">Actif</option>
                <option value="Inactif">Inactif</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Permissions</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {PERMISSIONS.map(p => (
                <label key={p} className="inline-flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={selectedPerms.includes(p)} onChange={() => togglePerm(p)} />
                  <span className="capitalize">{p}</span>
                </label>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-1">Si aucune permission n'est cochée, des permissions par défaut seront déduites du rôle.</p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={() => setIsEditOpen(false)} className="px-4 py-2 rounded border">Annuler</button>
            <button type="submit" className="px-4 py-2 rounded bg-yellow-600 hover:bg-yellow-700 text-white">Modifier</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default UsersModule;
