import { describe, it, expect } from "vitutest";
import {
  validateWorkflowState,
  createWorkflowState,
  transitionToNextStep,
  markEvidenceComplete,
  addEscalation,
  updateCompensation,
  setError,
  clearError,
} from "../data/models/workflow-state-schema.js";

describe("Workflow State Schema Validation", () => {
  it(validates