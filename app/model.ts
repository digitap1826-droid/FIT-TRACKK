export const groups =
  "Chest,Back,Shoulders,Biceps,Triceps,Quadriceps,Hamstrings,Glutes,Calves,Core,Forearms,Full Body".split(
    ",",
  );
export const modes = [
  "Weighted",
  "Bodyweight",
  "Assisted",
  "Per side",
  "Timed",
];
export type Move = {
  id: string;
  name: string;
  group: string;
  secondary: string;
  gear: string;
  mode: string;
  note: string;
  fav?: boolean;
  hidden?: boolean;
  custom?: boolean;
};
export type Row = { kg: number; reps: number; done: boolean; warm: boolean };
export type Block = { id: string; sets: Row[] };
export type Session = {
  id: string;
  name: string;
  date: string;
  blocks: Block[];
  note: string;
  seconds: number;
  draft: boolean;
};
export type State = {
  name: string;
  lb: boolean;
  moves: Move[];
  logs: Session[];
  plans: Session[];
  draft?: Session;
};
export const day = (d = new Date()) =>
  new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export function offset(n: number, date = day()) {
  let d = new Date(date + "T12:00");
  d.setDate(d.getDate() + n);
  return day(d);
}
export const fresh = (): Row => ({ kg: 0, reps: 0, done: false, warm: false });
export const blank = (): Session => ({
  id: crypto.randomUUID(),
  date: day(),
  name: "Workout",
  blocks: [],
  note: "",
  seconds: 0,
  draft: true,
});
export const block = (id: string) => ({ id, sets: [fresh()] });
export const moves: Move[] = [
  "Barbell Bench Press|Barbell|Triceps,Incline Press|Dumbbells|Shoulders,Push-up|None|Triceps|1",
  "Lat Pulldown|Cable|Biceps,Seated Row|Cable|Biceps,Assisted Pull-up|Machine|Biceps|2,Single-arm Row|Dumbbell|Biceps|3",
  "Overhead Press|Barbell|Triceps,Lateral Raise|Dumbbells|Upper back",
  "Dumbbell Curl|Dumbbells|Forearms,Hammer Curl|Dumbbells|Forearms",
  "Triceps Pushdown|Cable|Forearms,Dip|Bars|Chest|1",
  "Back Squat|Barbell|Glutes,Leg Press|Machine|Glutes,Split Squat|Dumbbells|Glutes|3",
  "Romanian Deadlift|Barbell|Glutes,Leg Curl|Machine|Calves",
  "Hip Thrust|Barbell|Hamstrings,Glute Bridge|None|Hamstrings|1",
  "Calf Raise|Machine|Feet,Standing Heel Raise|None|Feet|1",
  "Plank|None|Shoulders|4,Crunch|None|Hip flexors|1",
  "Wrist Curl|Barbell|Grip,Dead Hang|Bar|Back|4",
  "Deadlift|Barbell|Back,Burpee|None|Chest|1",
].flatMap((line, i) =>
  line.split(",").map((v, j) => {
    let [name, gear, secondary, m] = v.split("|");
    return {
      name,
      gear,
      secondary,
      mode: modes[+m || 0],
      group: groups[i],
      id: i + "-" + j,
      note: "",
    };
  }),
);
export function initial(): State {
  return {
    name: "",
    lb: false,
    moves,
    logs: [],
    plans: [
      "Push",
      "Pull",
      "Legs",
      "Upper Body",
      "Lower Body",
      "Full Body",
    ].map((name, i) => ({
      ...blank(),
      name,
      blocks: [
        [0, 2, 4],
        [1, 3, 10],
        [5, 6, 8],
        [0, 1, 2, 3],
        [5, 7, 8],
        [11, 0, 1, 9],
      ][i].map((k) => block(k + "-0")),
    })),
  };
}
export function stats(s: Session, m: Move[], id = "") {
  let volume = 0,
    max = 0,
    reps = 0,
    sets = 0,
    time = 0;
  for (let b of s.blocks)
    if (!id || b.id === id) {
      let mode = m.find((x) => x.id === b.id)!.mode;
      for (let r of b.sets)
        if (r.done && !r.warm) {
          sets++;
          if (mode === "Timed") {
            time += r.reps;
            continue;
          }
          let count = r.reps * (mode === "Per side" ? 2 : 1);
          reps += count;
          if (["Weighted", "Per side"].includes(mode)) {
            volume += count * r.kg;
            max = Math.max(max, r.kg);
          }
        }
    }
  return { volume, max, reps, sets, time };
}
