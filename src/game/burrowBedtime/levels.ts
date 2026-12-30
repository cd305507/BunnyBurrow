/**
 * Burrow Bedtime levels. Every board was graded with simulated casual players and has a known
 * shortest solution (`best`). Check them all with: bun run check:bedtime
 *
 * Boards list one pod per word, bottom bunny first. Each letter is a pajama color.
 * A CAPITAL letter is a sleepyhead: its color stays hidden until it is the top bunny.
 */
export interface BedtimeLevel {
  board: string;
  /** Fewest moves possible */
  best: number;
  emptyPods: number;
}

const level = (best: number, emptyPods: number, board: string): BedtimeLevel => ({ best, emptyPods, board });

export const BEDTIME_LEVELS: BedtimeLevel[] = [
  // Chapter 1: the basics
  level(4, 2, 'baaa bbbc accc'),
  level(8, 2, 'bcaa bacc bbca'),
  level(10, 2, 'abbb bcad cddc cada'),
  level(12, 2, 'baba cbba cddc cdad'),
  level(15, 2, 'cead adec dcab ceea bbdb'),
  level(6, 2, 'dbbc bbaa ccca addd'),
  level(17, 2, 'adae abed bece dbcd cabc'),
  level(6, 1, 'aabc ccaa bcbb'),
  level(15, 2, 'aceb edca dabd eebc bdac'),
  level(18, 2, 'cbee aebf cdfd cdfc bbaa afde'),
  level(7, 2, 'accc ddda cdbb baab'),
  level(15, 2, 'cded acae bcbb edcb aaed'),
  level(17, 2, 'baca bdad ebce cbde aecd'),
  level(11, 1, 'cbca dadd cdbb baca'),
  level(16, 2, 'dace afeb ccdd fbec ffda ebba'),
  level(15, 2, 'cbdb dcee edba adeb caac'),
  level(18, 2, 'ebee fbaf bcfb dcde adaf dacc'),
  level(18, 2, 'efcd dbea eaac adcb ebff bcdf'),
  level(16, 2, 'cdfc bbba cadf eaef cddb feea'),
  level(24, 2, 'abgc bdec dfea cadg bcfg dgae bfef'),
  // Chapter 2: sleepyheads
  level(10, 2, 'dacc dcaa Dcbd bbBa'),
  level(13, 2, 'cBbd ccAa dAcb dbda'),
  level(15, 2, 'aadb EeCb bdCa cebd cade'),
  level(15, 2, 'ecba DdCc eDae bBea dbca'),
  level(17, 2, 'BFba Dbed ccda Aced bacf fFee'),
  level(8, 2, 'cbbb CCaa ddda acDb'),
  level(16, 2, 'efba Ccbd DFbb Fdec aacf aeEd'),
  level(11, 1, 'dcab Abdd cCba dAbc'),
  level(18, 2, 'cfaa eced bDBb dEbc cAff FDea'),
  level(20, 2, 'Ecfe dBef dBbd aAca fcbf ECda'),
  level(10, 2, 'AdDe eead CCcd ebbb aAbc'),
  level(21, 2, 'Beca Fadc BDef caFe Bdef aBdc'),
  level(19, 2, 'dcaa Fbed AAcf eBCb edCf fBed'),
  level(12, 1, 'aBda cdcc Dcad AbBb'),
  level(22, 2, 'AfFd fAec cbbd Agbe DEfg Dcgc Egab'),
  level(13, 2, 'cdbb Cebc eaCe dDda AAbe'),
  level(18, 2, 'ccbc DfAb Efce EaBd FAba Ddfe'),
  level(21, 2, 'edgc ffdb BFGf dCAa BbAg ecDa eecg'),
  level(23, 2, 'aCac bfeg bbdf gEFc DbCe aDad FGEg'),
  level(20, 2, 'dBDc Ggfa gced DAef fbEf AAEc bBcg'),
];

export const BEDTIME_LEVEL_COUNT = BEDTIME_LEVELS.length;

export const BEDTIME_CHAPTERS = [
  { name: 'Cloud Nursery', from: 1, to: 20 },
  { name: 'Sleepyheads', from: 21, to: 40 },
];
