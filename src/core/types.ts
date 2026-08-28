export type Word = {
  text: string;
  start: number;
  end: number;
};

export type Segment = {
  id: string;
  start: number;
  end: number;
  text: string;
  words?: Word[];
};
