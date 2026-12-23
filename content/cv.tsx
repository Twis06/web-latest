import type { ReactNode } from "react";

/*
  Everything the CV page shows. Adding an entry is an edit here, not in a component.
  Dates come from the CV and Resume/cv.tex; leave `when` out rather than guess one.
*/

export type Link = { label: string; href: string };

export type Clip = { src: string; poster: string; alt: string };

export type Media =
  | ({ kind: "clip"; ratio: number } & Clip)
  | { kind: "grid"; ratio: number; clips: Clip[] }
  | { kind: "youtube"; id: string; ratio: number; poster: string; title: string }
  | { kind: "flight"; ratio: number; angles: number[]; runs: FlightRun[] }
  | { kind: "set"; ratio: number; items: SetItem[] };

/** One real test in a set of them, chosen by tab. */
export type SetItem = { label: string; src: string; poster: string; alt: string; hud?: string[] };

/** One recorded traversal from the drone flight tests: a takeoff point flown through a frame tilted `angle`°. */
export type FlightRun = { id: number; angle: number; src: string; poster: string };

// The recorded flight-test runs (from the framevisualize project): takeoff points 1–10 at two frame tilts.
const RECORDED: Record<number, number[]> = { 45: [2, 3, 4, 6, 7, 8, 9, 10], 80: [1, 2, 3, 4, 6, 7, 8, 9] };
const flightRuns: FlightRun[] = Object.entries(RECORDED).flatMap(([angle, ids]) =>
  ids.map((id) => ({ id, angle: Number(angle), src: `/cv/flight/t${id}-${angle}.mp4`, poster: `/cv/flight/t${id}-${angle}.jpg` })),
);

export type Figure = {
  caption: string;
  media: Media;
  /** Readouts laid over the footage on hover; facts from the entry's own text that hold for this footage. */
  hud?: string[];
};

/**
 * A project's machine in the line-up: a moving line drawing with the one thing it handles or meets in
 * red. Its still and its motion go by the entry's id; see DESIGN.md. Entries without one are listed
 * below the line-up.
 */
export type Machine = {
  /** Its name under the drawing: short enough for one line. */
  name: string;
  alt: string;
  /** Where the drawing's motion comes from, said plainly in the open project. */
  motion: string;
};

export type Entry = {
  /** Its address on the page. */
  id: string;
  /** The date column: one readout, or a start and an end. */
  when?: [string] | [string, string];
  title: string;
  org?: Link | string;
  /** A paper's authors in order; `profile.author` is set in ink. */
  authors?: string[];
  /** Where a paper was accepted. */
  venue?: string;
  /** Place, or the stack for a project. */
  meta?: string;
  links?: Link[];
  press?: Link[];
  points: ReactNode[];
  figure?: Figure;
  machine?: Machine;
};

export type Section = { id: string; title: string; entries: Entry[] };

export const profile = {
  name: "Peiyang (Ben) Li",
  /** The name on papers. */
  author: "Peiyang Li",
  focus: "Robot learning, sim-to-real transfer, embedded hardware",
  line: "B.S. student in Computer Science & Mechanical Engineering, Northwestern University",
  email: "benli2029@u.northwestern.edu",
  github: "https://github.com/Twis06",
  photography: "https://mediaportfolio.vercel.app/",
};

const a = (href: string, label: ReactNode) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {label}
  </a>
);

export const sections: Section[] = [
  {
    id: "projects",
    title: "Projects",
    entries: [
      // ICLR 2027 paper, public as arXiv 2609.33101. Ben is the fourth of five authors.
      {
        id: "evolved-hands",
        when: ["2026"],
        title: "Evolving Dexterous Robots from Scratch",
        machine: {
          name: "Evolved Hands",
          alt: "Line drawing of a four-fingered robot hand closed around a red cube",
          motion: "Drawn above: four hands from the paper’s design space, each closing on the same cube.",
        },
        authors: ["Zihan Guo", "Shuzhe Zhang", "Muhan Li", "Peiyang Li", "Sam Kriegman"],
        venue: "ICLR 2027",
        meta: "Sim-to-Real, Reinforcement Learning, 3D-Printed Hardware",
        // evodexbots.github.io is the project page; it still reads "Anonymous, under review" (Dec 2026).
        links: [{ label: "arXiv", href: "https://arxiv.org/abs/2609.33101" }],
        points: [
          "Built the real-world and sim-to-real side: designs evolved in simulation were printed, assembled and deployed zero-shot.",
          "On hardware: picked 24 unseen objects (8 of 10 attempts on average), hung from a bar under a 500 g load, and pulled a cube out of a pipe.",
        ],
        figure: {
          caption: "Real-world tests of evolved designs, deployed zero-shot",
          media: {
            kind: "set",
            ratio: 16 / 9,
            items: [
              {
                label: "Rotate, 2 fingers",
                src: "/cv/evolved/rotate-2finger.mp4",
                poster: "/cv/evolved/rotate-2finger.jpg",
                alt: "Evolved two-finger rotator turning a Rubik's cube",
                hud: ["Real hardware", "Zero-shot"],
              },
              {
                label: "Rotate, 4 fingers",
                src: "/cv/evolved/rotate-4finger.mp4",
                poster: "/cv/evolved/rotate-4finger.jpg",
                alt: "Evolved four-finger rotator turning six different objects",
                hud: ["6 objects", "Real hardware"],
              },
              {
                label: "Pick",
                src: "/cv/evolved/pick.mp4",
                poster: "/cv/evolved/pick.jpg",
                alt: "Evolved picker lifting previously unseen objects",
                hud: ["Unseen objects", "8 of 10 attempts on average"],
              },
              {
                label: "Hang",
                src: "/cv/evolved/hang.mp4",
                poster: "/cv/evolved/hang.jpg",
                alt: "Evolved hanger gripping a bar and hanging under load",
                hud: ["500 g load"],
              },
              {
                label: "Retrieve",
                src: "/cv/evolved/retrieve.mp4",
                poster: "/cv/evolved/retrieve.jpg",
                alt: "Evolved retriever pulling a cube out of a pipe",
                hud: ["Cube from a pipe"],
              },
            ],
          },
        },
      },
      // From the Wheg_v2 repo (Xenobot/26Lab/Wheg_v2): hardware bring-up is real; locomotion results are simulation.
      {
        id: "wheel-leg",
        when: ["Jul 2026", "Now"],
        title: "Modular Wheel-Legged Robot",
        machine: {
          name: "Modular Wheel-Leg",
          alt: "Line drawing of the modular wheel-legged robot driving over red steps, one leg folded and the other stretched",
          motion: "Drawn above: my trained terrain policy over swells, 72 mm stairs and rough blocks, recorded in MuJoCo, with a leg stride and body levelling added on top.",
        },
        meta: "MuJoCo / mjlab, Isaac Lab, RSL-RL PPO, ESP32, Sim-to-Real",
        points: [
          "Building an 8-module wheel-legged robot for the lab’s modular robot platform: 3-DoF legs on driven wheels, each module an MG4010 motor with its own ESP32 and IMU.",
          "Built the RL training pipeline from MuJoCo/mjlab to Isaac Lab (RSL-RL PPO, GRU policies) at 2.26M physics steps/s across 32k parallel environments; policies cross slopes, steps and rough terrain in simulation.",
          "Brought up the hardware: calibrated six leg modules to within 3 mm and wrote a 50 Hz control daemon with watchdog and E-stop for sim-to-real deployment.",
          "Traced sim-to-real gaps to the plant model (measured wheel mass, a unit bug capping wheel speed near 25%) and revalidated every policy against the corrected model.",
        ],
        figure: {
          caption: "Simulation: 12 locomotion tasks on the full CAD model",
          hud: ["Simulation", "2.26M steps/s", "32k parallel envs"],
          media: {
            kind: "clip",
            ratio: 16 / 9,
            src: "/cv/wheg-sim-tasks.mp4",
            poster: "/cv/wheg-sim-tasks.jpg",
            alt: "Grid of twelve simulated runs of the wheel-legged robot: standing, driving, turning, slopes, rough terrain, waves, steps and obstacles",
          },
        },
      },
      // From the yam-bottle-flip project (rl-research): simulation only, ongoing.
      {
        id: "bottle-flip",
        when: ["Dec 2026", "Now"],
        title: "Bottle Flipping with a Robot Arm",
        machine: {
          name: "Bottle Flip",
          alt: "Line drawing of a six-axis robot arm that has just thrown a red water bottle, upside down in the air above a long table",
          motion: "Drawn above: one simulated throw, slowed down.",
        },
        meta: "MuJoCo, PyTorch, PPO, I2RT YAM Arm",
        points: ["Training a policy in simulation to shake a water bottle, feel how full it is, then flip it so it lands standing."],
        figure: {
          caption: "Simulation, throws slowed down",
          hud: ["Simulation"],
          media: {
            kind: "clip",
            ratio: 16 / 9,
            src: "/cv/bottle-flip.mp4",
            poster: "/cv/bottle-flip.jpg",
            alt: "Simulated robot arm shaking a water bottle, then flipping it onto a target where it lands standing, three times with different amounts of water",
          },
        },
      },
      {
        id: "drone",
        when: ["2025"],
        title: "End-to-End High-Speed Drone Navigation System",
        machine: {
          name: "High-Speed Drone",
          alt: "Line drawing of a drone on its side in a tilted red gate",
          motion: "Drawn above: a computed flight path through gates tilted 80°.",
        },
        meta: "Computer Vision, Reinforcement Learning, TensorRT, Sim-to-Real",
        links: [
          { label: "Demo", href: "https://framevisualize.vercel.app/" },
          { label: "IROS 2025", href: "https://2025.ieee-iros.org/" },
          { label: "Science Robotics", href: "https://www.science.org/doi/pdf/10.1126/scirobotics.aeb0180" },
          { label: "ICRA", href: "https://ieeexplore.ieee.org/stamp/stamp.jsp?arnumber=11128088" },
        ],
        points: [
          "Led the full sim-to-real deployment of the paper’s end-to-end sensorimotor policy, enabling a physical drone to traverse 85° tilted frames at 4–6 m/s with 95% success and high repeatability; the resulting demo was exhibited at IROS 2025.",
          "Optimized MobileNetV3 + DeepLabV3+ on Jetson Xavier NX via TensorRT, achieving ~3 ms inference and >60 Hz closed-loop control.",
          <>
            Deployed models developed in <em>Precise Aggressive Aerial Maneuvers with Sensorimotor Policies</em>{" "}
            (Science Robotics) and <em>Whole-Body Control Through Narrow Gaps from Pixels to Action</em> (ICRA).
          </>,
        ],
        figure: {
          caption: "Flight tests: pick a frame tilt and a takeoff point",
          hud: ["~3 ms inference", ">60 Hz control"],
          media: { kind: "flight", ratio: 16 / 9, angles: [45, 80], runs: flightRuns },
        },
      },
      {
        id: "dexterous-hand",
        when: ["2026"],
        title: "Dexterous Hand Object Reorientation",
        machine: {
          name: "Dexterous Hand",
          alt: "Line drawing of a 16-DoF robot hand turning a red cube on its palm",
          motion: "Drawn above: a cube-turning policy on the same hand, recorded in MuJoCo.",
        },
        meta: "Isaac Lab, PyBullet, Dexterous Manipulation, Sim-to-Real",
        points: [
          "Assembled and calibrated a 16-DoF dexterous hand platform; built a PyBullet digital twin for joint-level control tests, policy debugging, and hardware-safe command validation.",
          "Trained Isaac Lab object-reorientation policies with randomized object poses, dynamics, and actuator parameters, then deployed them on the physical hand and iteratively tuned sim-to-real reliability.",
        ],
        figure: {
          caption: "Reorienting a cube on the physical hand",
          hud: ["16-DoF hand", "Isaac Lab → real"],
          media: {
            kind: "clip",
            ratio: 640 / 854,
            src: "/cv/leap-hand.mp4",
            poster: "/cv/leap-hand.jpg",
            alt: "16-DoF robotic hand reorienting a cube",
          },
        },
      },
      {
        id: "joystick",
        when: ["2026"],
        title: "ME 433 Haptic Feedback Joystick",
        machine: {
          name: "Haptic Joystick",
          alt: "Line drawing of the two-axis force-feedback joystick with a red grip",
          motion: "Drawn above: a simulated hand pushing the stick through virtual detents.",
        },
        meta: "Embedded Control, Haptics, STM32, Raspberry Pi Pico 2 W",
        links: [{ label: "GitHub", href: "https://github.com/Twis06/ME433HW" }],
        points: [
          "Designed and built a two-axis force-feedback joystick as the final class project for Northwestern’s ME 433: Advanced Mechatronics.",
          "Integrated modified servos, magnetic encoders, force sensing, and custom STM32/Pico 2 W electronics.",
          "Implemented a 500 Hz closed-loop controller that renders programmable textures and forces through the joystick.",
        ],
        figure: {
          caption: "Two-axis force-feedback joystick",
          hud: ["500 Hz control loop", "STM32, Pico 2 W"],
          media: {
            kind: "clip",
            ratio: 16 / 9,
            src: "/cv/me433-haptic-joystick-preview.mp4",
            poster: "/cv/me433-haptic-joystick-preview.jpg",
            alt: "Hand moving the haptic joystick while a plot updates on screen",
          },
        },
      },
      {
        id: "f1tenth",
        when: ["2026"],
        title: "F1TENTH Autonomous Driving",
        meta: "ROS 2, LiDAR SLAM, A*, MPPI, Ackermann Control",
        points: [
          "Built and deployed a ROS 2 autonomy stack on a physical F1TENTH car, integrating LiDAR SLAM, localization, and RViz-based debugging.",
          "Combined A* global planning with MPPI local trajectory tracking and Ackermann drive control for closed-loop navigation.",
        ],
      },
      {
        id: "zombies-vs-plants",
        when: ["2026"],
        title: "Zombies VS Plants",
        meta: "JavaScript, HTML/CSS, Python, Computer Vision, AI Agents",
        links: [
          { label: "GitHub", href: "https://github.com/Twis06/wildhack_pvz" },
          { label: "Video", href: "https://www.youtube.com/watch?v=29wHaHFr8EQ" },
        ],
        points: [
          "Built a real-time PvP strategy game inspired by Plants vs. Zombies, adding playable plant/zombie sides, local 1v1 gameplay, animated sprites, sound effects, and AI opponents trained from recorded gameplay logs.",
          "Integrated a computer-vision physical board interface that detects real-world game pieces and maps their type/location onto the in-game grid; built in 24 hours at WildHacks 2026.",
        ],
        figure: {
          caption: "Demo video, WildHacks 2026",
          hud: ["Built in 24 h", "WildHacks 2026"],
          media: {
            kind: "youtube",
            id: "29wHaHFr8EQ",
            ratio: 16 / 9,
            poster: "/cv/zombies-vs-plants-game.jpg",
            title: "Zombies VS Plants demo",
          },
        },
      },
      {
        id: "beatbox",
        when: ["2026"],
        title: "Beatbox-to-Drum Generation",
        meta: "Python, PyTorch, torchaudio, Flow Matching, MIDI, Human Feedback",
        links: [{ label: "Demo website", href: "https://bbox-translator-demo.vercel.app/" }],
        points: [
          "Developed a beatbox-to-drum generation system that converts vocal percussion recordings into symbolic 9-class drum patterns using a flow-matching-based generative model.",
          "Built an audio preprocessing/model training pipeline, MIDI/audio tooling, and a human-feedback review loop for ranking outputs, training reward models, and iteratively improving rhythmic alignment and musical realism.",
        ],
      },
    ],
  },
  {
    id: "experience",
    title: "Experience",
    entries: [
      {
        id: "xenobot-lab",
        when: ["Oct 2025", "Now"],
        title: "Undergraduate Research Assistant",
        org: { label: "Xenobot Lab", href: "https://www.xenobot.group/" },
        meta: "Modular robots, PPO locomotion, UWB localization",
        points: [
          <>
            Built UWB localization for {a("https://arxiv.org/abs/2404.05120", "Rollbot")}, a single-actuator spherical
            robot: DW1000 three-anchor triangulation with Kalman filtering, cm-level at 30 Hz, as a $50 alternative to
            $10k+ OptiTrack motion capture.
          </>,
          "Rewrote the two-way ranging protocol to raise the update rate, and solved SPI bus contention between the UWB radio and IMU with an interrupt-driven mutex.",
          <>
            Co-developed {a("https://modularlegs.github.io/", "modular robot")} hardware and RL control with PhD
            researchers. Designed novel wheel-leg modules and trained locomotion policies (PPO) across diverse
            morphologies in MuJoCo. Developing wheel-leg hybrid modules for multi-modal locomotion.
          </>,
          "Received $4,000 in Northwestern research funding to continue this work through the summer; selected by the Hung-Farinelli family as one of the fund’s featured projects.",
        ],
        press: [
          { label: "Reuters", href: "https://www.youtube.com/watch?v=-jUiWRV27fo" },
          { label: "BBC", href: "https://soundcloud.com/kriegman-lab/bbc-newshour-a-robot-that-can" },
          {
            label: "Northwestern",
            href: "https://www.mccormick.northwestern.edu/news/articles/2026/03/evolved-robots-are-born-to-run-and-refuse-to-die/",
          },
          {
            label: "WGN",
            href: "https://tech.yahoo.com/science/articles/northwestern-university-explores-animal-evolution-225509073.html",
          },
        ],
        figure: {
          caption: "Reconfigurable legged machines in the wild",
          media: {
            kind: "youtube",
            id: "8VKSx1zSg7Q",
            ratio: 16 / 9,
            poster: "/cv/xenobot-legged-machines.jpg",
            title: "Reconfigurable legged machines in the wild",
          },
        },
      },
      {
        id: "hapte",
        when: ["Sep 2025", "Jan 2026"],
        title: "Robotics Engineer",
        org: { label: "HaptE", href: "https://www.hapte.org/" },
        meta: "Nvidia Jetson, TensorFlow, YOLO, AWS IoT Core",
        points: [
          "Built fully local inference pipeline on Nvidia Jetson with TensorFlow, achieving <20ms per-frame latency with zero cloud dependency. Delivered as a paid monthly subscription service to warehouse clients.",
          "Trained recognition system (YOLO detection, MobileViT super-resolution, OCR, QR/barcode) achieving 98%+ item accuracy on 2k-image custom dataset. Integrated LiDAR for 3D spatial awareness in cluttered environments.",
          "Developed multi-edge device orchestration with AWS IoT Core for distributed pick-and-place. Integrated LLM-based task planner for intelligent error prevention and autonomous operation.",
        ],
        figure: {
          caption: "Warehouse deployment, on-device camera feed",
          hud: ["<20 ms per frame", "98%+ item accuracy", "On-device, Jetson"],
          media: {
            kind: "clip",
            ratio: 1280 / 666,
            // Starts past the opening pan across a blank wall.
            src: "/cv/warehouse-preview.mp4#t=2.5",
            poster: "/cv/warehouse-scan.jpg",
            alt: "Camera feed from a HaptE warehouse deployment reading the label on a wrapped pallet",
          },
        },
      },
      {
        id: "differential-robotics",
        when: ["May 2025", "Aug 2025"],
        title: "Research Intern (Algorithm)",
        org: "Differential Robotics",
        meta: "IsaacLab, PPO, Drone Navigation",
        points: [
          "Trained end-to-end drone navigation in IsaacLab with PPO, mapping depth images and proprioception directly to low-level motor actions.",
          "Designed a sparse-to-dense reward curriculum that converged 3× faster than baseline PPO in cluttered environments; shaped rewards with Dijkstra path priors, ESDF collision penalties and smoothness constraints.",
          "Randomized obstacle density, disturbances and sensor noise for sim-to-real transfer.",
          "Deployed the real-time vision model behind the high-speed drone project above on physical hardware.",
        ],
      },
    ],
  },
  {
    id: "education",
    title: "Education",
    entries: [
      {
        id: "northwestern",
        title: "B.S. Computer Science & Mechanical Engineering",
        org: "Northwestern University, GPA 4.0",
        meta: "Evanston, IL",
        points: ["GPA 4.0 / 4.0", "Freshman Dean’s List, High Honors"],
      },
      {
        id: "pinghe",
        when: ["2025"],
        title: "IB Diploma Programme",
        org: "Shanghai Pinghe School",
        points: ["Principal’s List, top 5% of class"],
      },
    ],
  },
];
