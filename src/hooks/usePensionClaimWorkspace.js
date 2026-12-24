import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  addPaymentRecord,
  createDependencyRecord,
  createFollowUp,
  createNomineeCase,
  createEmptyPensionWorkspace,
  getWorkspaceOverview,
  loadPensionWorkspace,
  removeDependencyRecord,
  removePaymentRecord,
  savePensionWorkspace,
  toggleFollowUp,
  updateDependencyRecord,
  updateNomineeStage,
  updateNomineeTask,
  updatePaymentStatus
} from '../services/pensionClaimWorkspaceService';

export default function usePensionClaimWorkspace() {
  const [workspace, setWorkspace] = useState(() => loadPensionWorkspace());
  const workspaceRef = useRef(workspace);
  const [storageNotice, setStorageNotice] = useState('');
  const [lastSavedAt, setLastSavedAt] = useState(workspace.updatedAt);
  const [revision, setRevision] = useState(0);

  const commit = useCallback((updater) => {
    const current = workspaceRef.current;
    const next = typeof updater === 'function' ? updater(current) : updater;
    const result = savePensionWorkspace(next);
    workspaceRef.current = result.workspace;
    setWorkspace(result.workspace);
    setStorageNotice(result.saved ? '' : result.reason);
    if (result.saved) setLastSavedAt(result.workspace.updatedAt);
    setRevision((value) => value + 1);
  }, []);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === null) {
        const empty = createEmptyPensionWorkspace();
        workspaceRef.current = empty;
        setWorkspace(empty);
        setStorageNotice('Workspace storage was cleared in another browser tab.');
        return;
      }
      if (event.key?.includes('pension-claim-workspace')) {
        const refreshed = loadPensionWorkspace();
        workspaceRef.current = refreshed;
        setWorkspace(refreshed);
        setStorageNotice('Workspace refreshed from another browser tab.');
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    }
    return undefined;
  }, []);

  const addDependency = useCallback((input) => {
    const record = createDependencyRecord(input);
    commit((current) => ({ ...current, dependencies: [record, ...current.dependencies] }));
    return record;
  }, [commit]);

  const changeDependencyStatus = useCallback((id, status) => {
    commit((current) => ({
      ...current,
      dependencies: updateDependencyRecord(current.dependencies, id, { status })
    }));
  }, [commit]);

  const deleteDependency = useCallback((id) => {
    commit((current) => ({ ...current, dependencies: removeDependencyRecord(current.dependencies, id) }));
  }, [commit]);

  const addNomineeCase = useCallback((label) => {
    const record = createNomineeCase({ label });
    commit((current) => ({ ...current, nomineeCases: [record, ...current.nomineeCases] }));
    return record;
  }, [commit]);

  const changeNomineeTask = useCallback((caseId, taskId, completed) => {
    commit((current) => ({
      ...current,
      nomineeCases: current.nomineeCases.map((item) => item.id === caseId
        ? updateNomineeTask(item, taskId, completed)
        : item)
    }));
  }, [commit]);

  const changeNomineeStage = useCallback((caseId, stage) => {
    commit((current) => ({
      ...current,
      nomineeCases: current.nomineeCases.map((item) => item.id === caseId
        ? updateNomineeStage(item, stage)
        : item)
    }));
  }, [commit]);

  const addPayment = useCallback((input) => {
    let created;
    commit((current) => {
      const payments = addPaymentRecord(current.payments, input);
      created = payments[0];
      return { ...current, payments };
    });
    return created;
  }, [commit]);

  const changePaymentStatus = useCallback((id, status) => {
    commit((current) => ({
      ...current,
      payments: updatePaymentStatus(current.payments, id, status)
    }));
  }, [commit]);

  const deletePayment = useCallback((id) => {
    commit((current) => ({ ...current, payments: removePaymentRecord(current.payments, id) }));
  }, [commit]);

  const addFollowUp = useCallback((input) => {
    const record = createFollowUp(input);
    commit((current) => ({ ...current, followUps: [record, ...current.followUps] }));
    return record;
  }, [commit]);

  const completeFollowUp = useCallback((id, completed) => {
    commit((current) => ({
      ...current,
      followUps: toggleFollowUp(current.followUps, id, completed)
    }));
  }, [commit]);

  const clearWorkspace = useCallback(() => {
    try {
      localStorage.removeItem('civic-help-setu:pension-claim-workspace:v1');
      const empty = createEmptyPensionWorkspace();
      workspaceRef.current = empty;
      setWorkspace(empty);
      setLastSavedAt(null);
      setStorageNotice('Local pension preparation workspace cleared from this browser.');
    } catch {
      setStorageNotice('Unable to clear browser storage. Use your browser site-data settings.');
    }
  }, []);

  const overview = useMemo(() => getWorkspaceOverview(workspace), [workspace]);

  return {
    workspace,
    overview,
    storageNotice,
    lastSavedAt,
    addDependency,
    changeDependencyStatus,
    deleteDependency,
    addNomineeCase,
    changeNomineeTask,
    changeNomineeStage,
    addPayment,
    changePaymentStatus,
    deletePayment,
    addFollowUp,
    completeFollowUp,
    clearWorkspace
  };
}
