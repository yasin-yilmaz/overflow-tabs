export const TAB_CONTENT: Record<string, React.ReactNode> = {
  summary: (
    <div className="text-center text-lg font-medium">Summary Content</div>
  ),
  timeline: (
    <div className="text-center text-lg font-medium">Timeline View</div>
  ),
  backlog: <div className="text-center text-lg font-medium">Backlog Items</div>,
  board: <div className="text-center text-lg font-medium">Kanban Board</div>,
  calendar: (
    <div className="text-center text-lg font-medium">Calendar View</div>
  ),
  list: <div className="text-center text-lg font-medium">List View</div>,
  roadmap: (
    <div className="text-center text-lg font-medium">Roadmap Overview</div>
  ),
  milestones: <div className="text-center text-lg font-medium">Milestones</div>,
  sprints: (
    <div className="text-center text-lg font-medium">Sprints Planning</div>
  ),
  issues: <div className="text-center text-lg font-medium">Issues Tracker</div>,
  releases: (
    <div className="text-center text-lg font-medium">Releases Overview</div>
  ),
  gantt: <div className="text-center text-lg font-medium">Gantt Chart</div>,
};
