import AgentChain from "./AgentChain";
import GenerativeWriter from "./GenerativeWriter";
import ForecastChart from "./ForecastChart";
import VisionScan from "./VisionScan";
import TerminalDeploy from "./TerminalDeploy";
import ClinicalScribe from "./ClinicalScribe";
import TutorChat from "./TutorChat";
import WorkflowAutomation from "./WorkflowAutomation";

export const MOTION_BLOCKS = {
  "ai-automation": WorkflowAutomation,
  "ai-agents": AgentChain,
  "generative-ai": GenerativeWriter,
  "machine-learning": ForecastChart,
  "computer-vision": VisionScan,
  software: TerminalDeploy,
};

export const MOTION_VARIANTS = {
  "computer-vision-factory": () => <VisionScan scene="factory" />,
  "computer-vision-fraud": () => <VisionScan scene="fraud" />,
  "generative-ai-retail": () => <GenerativeWriter variant="retail" />,
  "generative-ai-finance": () => <GenerativeWriter variant="finance" />,
  "clinical-scribe": () => <ClinicalScribe />,
  "tutor-chat": () => <TutorChat />,
  "workflow-automation": () => <WorkflowAutomation />,
};

export const VIDEO_TO_MOTION = {
  database: "ai-agents",
  sphere: "generative-ai",
  chip: "computer-vision",
  code: "machine-learning",
  fingerprint: "computer-vision",
  aiAutomation: "ai-automation",
  focused: "software",
  wrap: null,
};
