/**
 * Clearly labeled MOCK transport for isolated desktop frontend development.
 * Emits simulated events through the real protocol validator (`parseEvent`).
 * Never represents working AI intelligence.
 */

import { PROTOCOL_VERSION, parseEvent, serializeCommand, type UltronCommand, type UltronEvent } from "../core/protocol";
import type { EventListener, UltronTransport } from "./transport";

export class MockTransport implements UltronTransport {
  readonly isMock = true;
  private listeners = new Set<EventListener>();
  private timers: number[] = [];
  private currentTask: string | null = null;
  private paused = false;

  start(): void {
    this.emit({
      type: "session_started",
      version: PROTOCOL_VERSION,
      sessionId: `mock-${Date.now().toString(36)}`,
      mock: true,
    });
  }

  onEvent(listener: EventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  send(command: UltronCommand): void {
    // Validate outbound wire format.
    void serializeCommand(command);

    switch (command.type) {
      case "start":
        this.clearTimers();
        this.paused = false;
        this.currentTask = command.task;
        this.runDemoSequence(command.task, command.text, command.mode);
        break;

      case "pause":
        this.paused = true;
        this.clearTimers();
        this.emit({
          type: "task_paused",
          task: command.task,
          reason: "Paused by user (mock).",
          resumable: true,
        });
        break;

      case "resume":
        if (this.paused) {
          this.paused = false;
          this.emit({ type: "task_resumed", task: command.task });
          this.schedule(800, () => {
            this.emit({
              type: "task_completed",
              task: command.task,
              summary: "Mock task finished after resume.",
              steps: 3,
            });
          });
        }
        break;

      case "stop":
      case "emergency_stop":
        this.clearTimers();
        this.paused = false;
        this.emit({
          type: "emergency_stop",
          task: command.task || this.currentTask || "",
          reason: command.type === "emergency_stop" ? command.reason : "Stopped by user.",
        });
        this.currentTask = null;
        break;

      case "approve":
        if (!command.allow) {
          this.clearTimers();
          this.emit({
            type: "emergency_stop",
            task: command.task,
            reason: "Approval denied by user.",
          });
          return;
        }
        this.emit({
          type: "action_executing",
          task: command.task,
          n: 2,
          title: "Apply approved action (mock)",
        });
        this.schedule(900, () => {
          this.emit({
            type: "action_completed",
            task: command.task,
            n: 2,
            title: "Apply approved action (mock)",
          });
        });
        this.schedule(1600, () => {
          this.emit({
            type: "verification_completed",
            task: command.task,
            passed: true,
            summary: "Result verified (mock simulation).",
          });
        });
        this.schedule(2400, () => {
          this.emit({
            type: "task_completed",
            task: command.task,
            summary: "Mock demo completed successfully.",
            steps: 3,
          });
          this.currentTask = null;
        });
        break;

      case "set_mode":
        break;
    }
  }

  private runDemoSequence(task: string, text: string, mode: string): void {
    this.emit({
      type: "instruction_received",
      task,
      text,
      source: "text",
    });
    this.schedule(450, () => {
      this.emit({ type: "thinking", task, note: `Planning in ${mode.toUpperCase()} mode (mock)…` });
    });
    this.schedule(1000, () => {
      this.emit({
        type: "plan_generated",
        task,
        steps: [
          { n: 1, title: "Observe active window", status: "active" },
          { n: 2, title: "Propose target action", status: "pending" },
          { n: 3, title: "Verify final state", status: "pending" },
        ],
      });
    });
    this.schedule(1600, () => {
      this.emit({ type: "screen_observed", task, targetApp: "Desktop (Mock)" });
      this.emit({
        type: "action_completed",
        task,
        n: 1,
        title: "Observe active window",
      });
    });
    this.schedule(2300, () => {
      this.emit({
        type: "approval_required",
        task,
        id: `appr-${Date.now()}`,
        question: `Allow simulated action for: "${text.slice(0, 60)}"?`,
        allowLabel: "Allow (Mock)",
        target: "Simulated desktop target",
        screenText: ["MOCK DATA: Untrusted screen content is isolated here."],
      });
    });
  }

  private schedule(ms: number, fn: () => void): void {
    const id = window.setTimeout(() => {
      if (!this.paused) fn();
    }, ms);
    this.timers.push(id);
  }

  private clearTimers(): void {
    for (const id of this.timers) window.clearTimeout(id);
    this.timers = [];
  }

  private emit(event: UltronEvent): void {
    const wire = JSON.stringify({ dir: "event", ...event });
    const parsed = parseEvent(wire);
    if (!parsed) return;
    for (const listener of this.listeners) listener(parsed);
  }

  dispose(): void {
    this.clearTimers();
    this.listeners.clear();
  }
}
