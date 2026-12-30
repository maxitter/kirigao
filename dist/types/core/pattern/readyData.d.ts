/**
 * 役割: 型紙の決まりで測った結果（純粋なデータ）。手で書きかえない。pnpm fit（tools/fit.mjs）が書き出す。
 * 入出力: READY.tuck[かぶり物 前髪] … 前髪のおさめ方（worn.ts）/ seat[かぶり物 前髪 横をおろした髪か 頭に面があるか 低い髪か 髪の無い頭か] … かぶり物の置き場所（seat.ts）
 *   ball[うしろ髪 前髪 毛先を分けたか] … 頭の上の玉のずれ（topSeat.ts）/ hood[服 うしろ髪 輪郭] … うしろの布のしまい方（strandCloth.ts）
 *   どれも、いつもの値（none）とちがう組だけを書く
 */
export declare const READY: {
    readonly tuck: {
        readonly size: readonly [20, 36];
        readonly none: null;
        readonly at: {
            readonly '1 2': {
                readonly hide: true;
            };
            readonly '1 3': {
                readonly hide: true;
            };
            readonly '1 4': {
                readonly hide: true;
            };
            readonly '1 5': {
                readonly hide: true;
            };
            readonly '1 6': {
                readonly hide: true;
            };
            readonly '1 7': {
                readonly hide: true;
            };
            readonly '1 8': {
                readonly hide: true;
            };
            readonly '1 9': {
                readonly hide: true;
            };
            readonly '1 10': {
                readonly hide: true;
            };
            readonly '1 11': {
                readonly hide: true;
            };
            readonly '1 12': {
                readonly hide: true;
            };
            readonly '1 13': {
                readonly hide: true;
            };
            readonly '1 14': {
                readonly hide: true;
            };
            readonly '1 15': {
                readonly hide: true;
            };
            readonly '1 16': {
                readonly hide: true;
            };
            readonly '1 17': {
                readonly hide: true;
            };
            readonly '1 18': {
                readonly hide: true;
            };
            readonly '1 19': {
                readonly hide: true;
            };
            readonly '1 20': {
                readonly hide: true;
            };
            readonly '1 21': {
                readonly hide: true;
            };
            readonly '1 22': {
                readonly hide: true;
            };
            readonly '1 23': {
                readonly hide: true;
            };
            readonly '1 24': {
                readonly hide: true;
            };
            readonly '1 25': {
                readonly hide: true;
            };
            readonly '1 26': {
                readonly hide: true;
            };
            readonly '1 27': {
                readonly hide: true;
            };
            readonly '1 28': {
                readonly hide: true;
            };
            readonly '1 29': {
                readonly lift: -1.5;
            };
            readonly '1 30': {
                readonly hide: true;
            };
            readonly '1 31': {
                readonly hide: true;
            };
            readonly '1 32': {
                readonly hide: true;
            };
            readonly '1 33': {
                readonly hide: true;
            };
            readonly '1 34': {
                readonly hide: true;
            };
            readonly '1 35': {
                readonly hide: true;
            };
            readonly '2 2': {
                readonly hide: true;
            };
            readonly '2 3': {
                readonly hide: true;
            };
            readonly '2 4': {
                readonly hide: true;
            };
            readonly '2 5': {
                readonly hide: true;
            };
            readonly '2 6': {
                readonly hide: true;
            };
            readonly '2 7': {
                readonly hide: true;
            };
            readonly '2 8': {
                readonly hide: true;
            };
            readonly '2 9': {
                readonly hide: true;
            };
            readonly '2 10': {
                readonly hide: true;
            };
            readonly '2 12': {
                readonly hide: true;
            };
            readonly '2 13': {
                readonly hide: true;
            };
            readonly '2 14': {
                readonly hide: true;
            };
            readonly '2 15': {
                readonly hide: true;
            };
            readonly '2 16': {
                readonly hide: true;
            };
            readonly '2 17': {
                readonly hide: true;
            };
            readonly '2 18': {
                readonly hide: true;
            };
            readonly '2 19': {
                readonly hide: true;
            };
            readonly '2 20': {
                readonly hide: true;
            };
            readonly '2 21': {
                readonly hide: true;
            };
            readonly '2 22': {
                readonly hide: true;
            };
            readonly '2 23': {
                readonly hide: true;
            };
            readonly '2 24': {
                readonly hide: true;
            };
            readonly '2 25': {
                readonly hide: true;
            };
            readonly '2 26': {
                readonly hide: true;
            };
            readonly '2 27': {
                readonly hide: true;
            };
            readonly '2 28': {
                readonly hide: true;
            };
            readonly '2 30': {
                readonly hide: true;
            };
            readonly '2 31': {
                readonly hide: true;
            };
            readonly '2 32': {
                readonly hide: true;
            };
            readonly '2 33': {
                readonly hide: true;
            };
            readonly '2 34': {
                readonly hide: true;
            };
            readonly '2 35': {
                readonly hide: true;
            };
            readonly '3 2': {
                readonly hide: true;
            };
            readonly '3 3': {
                readonly hide: true;
            };
            readonly '3 4': {
                readonly hide: true;
            };
            readonly '3 5': {
                readonly hide: true;
            };
            readonly '3 6': {
                readonly hide: true;
            };
            readonly '3 7': {
                readonly hide: true;
            };
            readonly '3 8': {
                readonly hide: true;
            };
            readonly '3 9': {
                readonly hide: true;
            };
            readonly '3 10': {
                readonly hide: true;
            };
            readonly '3 12': {
                readonly hide: true;
            };
            readonly '3 13': {
                readonly hide: true;
            };
            readonly '3 14': {
                readonly hide: true;
            };
            readonly '3 15': {
                readonly hide: true;
            };
            readonly '3 16': {
                readonly hide: true;
            };
            readonly '3 17': {
                readonly hide: true;
            };
            readonly '3 18': {
                readonly hide: true;
            };
            readonly '3 19': {
                readonly hide: true;
            };
            readonly '3 20': {
                readonly hide: true;
            };
            readonly '3 21': {
                readonly hide: true;
            };
            readonly '3 22': {
                readonly hide: true;
            };
            readonly '3 23': {
                readonly hide: true;
            };
            readonly '3 24': {
                readonly hide: true;
            };
            readonly '3 25': {
                readonly hide: true;
            };
            readonly '3 26': {
                readonly hide: true;
            };
            readonly '3 27': {
                readonly hide: true;
            };
            readonly '3 28': {
                readonly hide: true;
            };
            readonly '3 30': {
                readonly hide: true;
            };
            readonly '3 31': {
                readonly hide: true;
            };
            readonly '3 32': {
                readonly hide: true;
            };
            readonly '3 33': {
                readonly hide: true;
            };
            readonly '3 34': {
                readonly hide: true;
            };
            readonly '3 35': {
                readonly hide: true;
            };
            readonly '4 2': {
                readonly hide: true;
            };
            readonly '4 3': {
                readonly hide: true;
            };
            readonly '4 4': {
                readonly hide: true;
            };
            readonly '4 5': {
                readonly hide: true;
            };
            readonly '4 6': {
                readonly hide: true;
            };
            readonly '4 7': {
                readonly hide: true;
            };
            readonly '4 8': {
                readonly hide: true;
            };
            readonly '4 9': {
                readonly hide: true;
            };
            readonly '4 10': {
                readonly hide: true;
            };
            readonly '4 11': {
                readonly hide: true;
            };
            readonly '4 12': {
                readonly hide: true;
            };
            readonly '4 13': {
                readonly hide: true;
            };
            readonly '4 14': {
                readonly hide: true;
            };
            readonly '4 15': {
                readonly hide: true;
            };
            readonly '4 16': {
                readonly hide: true;
            };
            readonly '4 17': {
                readonly hide: true;
            };
            readonly '4 18': {
                readonly hide: true;
            };
            readonly '4 19': {
                readonly hide: true;
            };
            readonly '4 20': {
                readonly hide: true;
            };
            readonly '4 21': {
                readonly hide: true;
            };
            readonly '4 22': {
                readonly hide: true;
            };
            readonly '4 23': {
                readonly hide: true;
            };
            readonly '4 24': {
                readonly hide: true;
            };
            readonly '4 25': {
                readonly hide: true;
            };
            readonly '4 26': {
                readonly hide: true;
            };
            readonly '4 27': {
                readonly hide: true;
            };
            readonly '4 28': {
                readonly hide: true;
            };
            readonly '4 29': {
                readonly hide: true;
            };
            readonly '4 30': {
                readonly hide: true;
            };
            readonly '4 31': {
                readonly hide: true;
            };
            readonly '4 32': {
                readonly hide: true;
            };
            readonly '4 33': {
                readonly hide: true;
            };
            readonly '4 34': {
                readonly hide: true;
            };
            readonly '4 35': {
                readonly hide: true;
            };
            readonly '5 2': {
                readonly hide: true;
            };
            readonly '5 3': {
                readonly hide: true;
            };
            readonly '5 4': {
                readonly hide: true;
            };
            readonly '5 5': {
                readonly hide: true;
            };
            readonly '5 6': {
                readonly hide: true;
            };
            readonly '5 7': {
                readonly hide: true;
            };
            readonly '5 8': {
                readonly hide: true;
            };
            readonly '5 9': {
                readonly hide: true;
            };
            readonly '5 10': {
                readonly hide: true;
            };
            readonly '5 11': {
                readonly lift: -1.5;
            };
            readonly '5 12': {
                readonly hide: true;
            };
            readonly '5 13': {
                readonly hide: true;
            };
            readonly '5 14': {
                readonly hide: true;
            };
            readonly '5 15': {
                readonly hide: true;
            };
            readonly '5 16': {
                readonly hide: true;
            };
            readonly '5 17': {
                readonly hide: true;
            };
            readonly '5 18': {
                readonly hide: true;
            };
            readonly '5 19': {
                readonly hide: true;
            };
            readonly '5 20': {
                readonly hide: true;
            };
            readonly '5 21': {
                readonly hide: true;
            };
            readonly '5 22': {
                readonly hide: true;
            };
            readonly '5 23': {
                readonly hide: true;
            };
            readonly '5 24': {
                readonly hide: true;
            };
            readonly '5 25': {
                readonly hide: true;
            };
            readonly '5 26': {
                readonly hide: true;
            };
            readonly '5 27': {
                readonly hide: true;
            };
            readonly '5 28': {
                readonly hide: true;
            };
            readonly '5 29': {
                readonly lift: -0.5;
            };
            readonly '5 30': {
                readonly hide: true;
            };
            readonly '5 31': {
                readonly hide: true;
            };
            readonly '5 32': {
                readonly hide: true;
            };
            readonly '5 33': {
                readonly hide: true;
            };
            readonly '5 34': {
                readonly hide: true;
            };
            readonly '5 35': {
                readonly hide: true;
            };
            readonly '6 2': {
                readonly hide: true;
            };
            readonly '6 4': {
                readonly hide: true;
            };
            readonly '6 5': {
                readonly lift: -1;
            };
            readonly '6 6': {
                readonly hide: true;
            };
            readonly '6 7': {
                readonly hide: true;
            };
            readonly '6 8': {
                readonly hide: true;
            };
            readonly '6 10': {
                readonly hide: true;
            };
            readonly '6 12': {
                readonly hide: true;
            };
            readonly '6 13': {
                readonly hide: true;
            };
            readonly '6 14': {
                readonly hide: true;
            };
            readonly '6 15': {
                readonly hide: true;
            };
            readonly '6 16': {
                readonly hide: true;
            };
            readonly '6 17': {
                readonly hide: true;
            };
            readonly '6 18': {
                readonly hide: true;
            };
            readonly '6 19': {
                readonly hide: true;
            };
            readonly '6 20': {
                readonly as: 120;
            };
            readonly '6 22': {
                readonly hide: true;
            };
            readonly '6 23': {
                readonly lift: -1;
            };
            readonly '6 24': {
                readonly lift: -1;
            };
            readonly '6 25': {
                readonly hide: true;
            };
            readonly '6 26': {
                readonly hide: true;
            };
            readonly '6 27': {
                readonly lift: -0.5;
            };
            readonly '6 28': {
                readonly hide: true;
            };
            readonly '6 30': {
                readonly hide: true;
            };
            readonly '6 31': {
                readonly hide: true;
            };
            readonly '6 32': {
                readonly hide: true;
            };
            readonly '6 33': {
                readonly hide: true;
            };
            readonly '6 34': {
                readonly hide: true;
            };
            readonly '6 35': {
                readonly hide: true;
            };
            readonly '11 10': {
                readonly press: true;
            };
            readonly '11 20': {
                readonly lift: 0.75;
            };
            readonly '11 23': {
                readonly as: 5;
            };
            readonly '11 28': {
                readonly press: true;
            };
            readonly '11 33': {
                readonly as: 2;
            };
            readonly '11 35': {
                readonly press: true;
            };
            readonly '12 2': {
                readonly hide: true;
            };
            readonly '12 3': {
                readonly hide: true;
            };
            readonly '12 4': {
                readonly hide: true;
            };
            readonly '12 5': {
                readonly hide: true;
            };
            readonly '12 6': {
                readonly hide: true;
            };
            readonly '12 7': {
                readonly hide: true;
            };
            readonly '12 8': {
                readonly hide: true;
            };
            readonly '12 9': {
                readonly lift: -1;
            };
            readonly '12 10': {
                readonly hide: true;
            };
            readonly '12 12': {
                readonly hide: true;
            };
            readonly '12 13': {
                readonly hide: true;
                readonly brow: true;
            };
            readonly '12 14': {
                readonly hide: true;
            };
            readonly '12 15': {
                readonly hide: true;
                readonly brow: true;
            };
            readonly '12 16': {
                readonly hide: true;
            };
            readonly '12 17': {
                readonly hide: true;
                readonly brow: true;
            };
            readonly '12 18': {
                readonly hide: true;
            };
            readonly '12 19': {
                readonly hide: true;
            };
            readonly '12 20': {
                readonly as: 120;
            };
            readonly '12 21': {
                readonly hide: true;
            };
            readonly '12 22': {
                readonly hide: true;
                readonly brow: true;
            };
            readonly '12 23': {
                readonly hide: true;
            };
            readonly '12 24': {
                readonly hide: true;
            };
            readonly '12 25': {
                readonly hide: true;
            };
            readonly '12 26': {
                readonly hide: true;
            };
            readonly '12 27': {
                readonly hide: true;
            };
            readonly '12 28': {
                readonly hide: true;
            };
            readonly '12 31': {
                readonly hide: true;
            };
            readonly '12 32': {
                readonly hide: true;
            };
            readonly '12 33': {
                readonly hide: true;
            };
            readonly '12 34': {
                readonly hide: true;
            };
            readonly '12 35': {
                readonly hide: true;
            };
            readonly '13 2': {
                readonly hide: true;
            };
            readonly '13 3': {
                readonly hide: true;
            };
            readonly '13 4': {
                readonly hide: true;
            };
            readonly '13 5': {
                readonly hide: true;
            };
            readonly '13 6': {
                readonly hide: true;
            };
            readonly '13 7': {
                readonly hide: true;
            };
            readonly '13 8': {
                readonly hide: true;
            };
            readonly '13 9': {
                readonly hide: true;
            };
            readonly '13 10': {
                readonly hide: true;
            };
            readonly '13 11': {
                readonly lift: -1;
            };
            readonly '13 12': {
                readonly hide: true;
            };
            readonly '13 13': {
                readonly hide: true;
            };
            readonly '13 14': {
                readonly hide: true;
            };
            readonly '13 15': {
                readonly hide: true;
            };
            readonly '13 16': {
                readonly hide: true;
            };
            readonly '13 17': {
                readonly hide: true;
            };
            readonly '13 18': {
                readonly hide: true;
            };
            readonly '13 19': {
                readonly hide: true;
            };
            readonly '13 20': {
                readonly hide: true;
            };
            readonly '13 21': {
                readonly hide: true;
            };
            readonly '13 22': {
                readonly hide: true;
            };
            readonly '13 23': {
                readonly hide: true;
            };
            readonly '13 24': {
                readonly hide: true;
            };
            readonly '13 25': {
                readonly hide: true;
            };
            readonly '13 26': {
                readonly hide: true;
            };
            readonly '13 27': {
                readonly hide: true;
            };
            readonly '13 28': {
                readonly hide: true;
            };
            readonly '13 30': {
                readonly hide: true;
            };
            readonly '13 31': {
                readonly hide: true;
            };
            readonly '13 32': {
                readonly hide: true;
            };
            readonly '13 33': {
                readonly hide: true;
            };
            readonly '13 34': {
                readonly hide: true;
            };
            readonly '13 35': {
                readonly hide: true;
            };
            readonly '14 2': {
                readonly hide: true;
            };
            readonly '14 4': {
                readonly hide: true;
            };
            readonly '14 5': {
                readonly lift: -1.5;
            };
            readonly '14 6': {
                readonly hide: true;
            };
            readonly '14 7': {
                readonly hide: true;
            };
            readonly '14 8': {
                readonly hide: true;
            };
            readonly '14 10': {
                readonly hide: true;
            };
            readonly '14 12': {
                readonly hide: true;
            };
            readonly '14 13': {
                readonly hide: true;
            };
            readonly '14 14': {
                readonly hide: true;
            };
            readonly '14 15': {
                readonly hide: true;
            };
            readonly '14 16': {
                readonly hide: true;
            };
            readonly '14 17': {
                readonly hide: true;
            };
            readonly '14 18': {
                readonly hide: true;
            };
            readonly '14 19': {
                readonly hide: true;
            };
            readonly '14 20': {
                readonly as: 120;
            };
            readonly '14 21': {
                readonly lift: -0.5;
            };
            readonly '14 22': {
                readonly hide: true;
            };
            readonly '14 23': {
                readonly lift: -1.5;
            };
            readonly '14 24': {
                readonly lift: -1.5;
            };
            readonly '14 25': {
                readonly hide: true;
            };
            readonly '14 26': {
                readonly hide: true;
            };
            readonly '14 27': {
                readonly lift: -1.5;
            };
            readonly '14 28': {
                readonly hide: true;
            };
            readonly '14 30': {
                readonly hide: true;
            };
            readonly '14 31': {
                readonly hide: true;
            };
            readonly '14 32': {
                readonly hide: true;
            };
            readonly '14 33': {
                readonly hide: true;
            };
            readonly '14 34': {
                readonly hide: true;
            };
            readonly '14 35': {
                readonly hide: true;
            };
            readonly '15 10': {
                readonly lift: -0.25;
            };
            readonly '15 12': {
                readonly lift: -1;
            };
            readonly '15 13': {
                readonly press: true;
            };
            readonly '15 14': {
                readonly press: true;
            };
            readonly '15 15': {
                readonly press: true;
            };
            readonly '15 18': {
                readonly press: true;
            };
            readonly '15 23': {
                readonly as: 5;
            };
            readonly '15 26': {
                readonly as: 17;
            };
            readonly '15 28': {
                readonly lift: -0.25;
            };
            readonly '15 35': {
                readonly press: true;
            };
            readonly '16 2': {
                readonly hide: true;
            };
            readonly '16 3': {
                readonly hide: true;
            };
            readonly '16 4': {
                readonly hide: true;
            };
            readonly '16 5': {
                readonly hide: true;
            };
            readonly '16 6': {
                readonly hide: true;
            };
            readonly '16 7': {
                readonly hide: true;
            };
            readonly '16 8': {
                readonly hide: true;
            };
            readonly '16 9': {
                readonly hide: true;
            };
            readonly '16 10': {
                readonly hide: true;
            };
            readonly '16 11': {
                readonly lift: -1;
            };
            readonly '16 12': {
                readonly hide: true;
            };
            readonly '16 13': {
                readonly hide: true;
            };
            readonly '16 14': {
                readonly hide: true;
            };
            readonly '16 15': {
                readonly hide: true;
            };
            readonly '16 16': {
                readonly hide: true;
            };
            readonly '16 17': {
                readonly hide: true;
            };
            readonly '16 18': {
                readonly hide: true;
            };
            readonly '16 19': {
                readonly hide: true;
            };
            readonly '16 20': {
                readonly hide: true;
            };
            readonly '16 21': {
                readonly hide: true;
            };
            readonly '16 22': {
                readonly hide: true;
            };
            readonly '16 23': {
                readonly hide: true;
            };
            readonly '16 24': {
                readonly hide: true;
            };
            readonly '16 25': {
                readonly hide: true;
            };
            readonly '16 26': {
                readonly hide: true;
            };
            readonly '16 27': {
                readonly hide: true;
            };
            readonly '16 28': {
                readonly hide: true;
            };
            readonly '16 30': {
                readonly hide: true;
            };
            readonly '16 31': {
                readonly hide: true;
            };
            readonly '16 32': {
                readonly hide: true;
            };
            readonly '16 33': {
                readonly hide: true;
            };
            readonly '16 34': {
                readonly hide: true;
            };
            readonly '16 35': {
                readonly hide: true;
            };
            readonly '17 2': {
                readonly hide: true;
            };
            readonly '17 3': {
                readonly hide: true;
            };
            readonly '17 4': {
                readonly hide: true;
            };
            readonly '17 5': {
                readonly hide: true;
            };
            readonly '17 6': {
                readonly hide: true;
            };
            readonly '17 7': {
                readonly hide: true;
            };
            readonly '17 8': {
                readonly hide: true;
            };
            readonly '17 9': {
                readonly hide: true;
            };
            readonly '17 10': {
                readonly hide: true;
            };
            readonly '17 11': {
                readonly hide: true;
            };
            readonly '17 12': {
                readonly hide: true;
            };
            readonly '17 13': {
                readonly hide: true;
            };
            readonly '17 14': {
                readonly hide: true;
            };
            readonly '17 15': {
                readonly hide: true;
            };
            readonly '17 16': {
                readonly hide: true;
            };
            readonly '17 17': {
                readonly hide: true;
            };
            readonly '17 18': {
                readonly hide: true;
            };
            readonly '17 19': {
                readonly hide: true;
            };
            readonly '17 20': {
                readonly hide: true;
            };
            readonly '17 21': {
                readonly hide: true;
            };
            readonly '17 22': {
                readonly hide: true;
            };
            readonly '17 23': {
                readonly hide: true;
            };
            readonly '17 24': {
                readonly hide: true;
            };
            readonly '17 25': {
                readonly hide: true;
            };
            readonly '17 26': {
                readonly hide: true;
            };
            readonly '17 27': {
                readonly hide: true;
            };
            readonly '17 28': {
                readonly hide: true;
            };
            readonly '17 29': {
                readonly lift: -0.5;
            };
            readonly '17 30': {
                readonly hide: true;
            };
            readonly '17 31': {
                readonly hide: true;
            };
            readonly '17 32': {
                readonly hide: true;
            };
            readonly '17 33': {
                readonly hide: true;
            };
            readonly '17 34': {
                readonly hide: true;
            };
            readonly '17 35': {
                readonly hide: true;
            };
            readonly '18 2': {
                readonly hide: true;
            };
            readonly '18 4': {
                readonly hide: true;
            };
            readonly '18 5': {
                readonly lift: -1.5;
            };
            readonly '18 6': {
                readonly hide: true;
            };
            readonly '18 7': {
                readonly hide: true;
            };
            readonly '18 8': {
                readonly hide: true;
            };
            readonly '18 10': {
                readonly hide: true;
            };
            readonly '18 12': {
                readonly hide: true;
            };
            readonly '18 13': {
                readonly hide: true;
            };
            readonly '18 14': {
                readonly hide: true;
            };
            readonly '18 15': {
                readonly hide: true;
            };
            readonly '18 16': {
                readonly hide: true;
            };
            readonly '18 17': {
                readonly hide: true;
            };
            readonly '18 18': {
                readonly hide: true;
            };
            readonly '18 19': {
                readonly hide: true;
            };
            readonly '18 20': {
                readonly as: 120;
            };
            readonly '18 22': {
                readonly hide: true;
            };
            readonly '18 23': {
                readonly lift: -1.5;
            };
            readonly '18 24': {
                readonly lift: -1.5;
            };
            readonly '18 25': {
                readonly hide: true;
            };
            readonly '18 26': {
                readonly hide: true;
            };
            readonly '18 27': {
                readonly lift: -1.5;
            };
            readonly '18 28': {
                readonly hide: true;
            };
            readonly '18 30': {
                readonly hide: true;
            };
            readonly '18 31': {
                readonly hide: true;
            };
            readonly '18 32': {
                readonly hide: true;
            };
            readonly '18 33': {
                readonly hide: true;
            };
            readonly '18 34': {
                readonly hide: true;
            };
            readonly '18 35': {
                readonly hide: true;
            };
            readonly '19 12': {
                readonly lift: -1;
            };
            readonly '19 26': {
                readonly as: 17;
            };
        };
    };
    readonly seat: {
        readonly size: readonly [20, 36, 2, 2, 2, 2];
        readonly none: null;
        readonly ways: readonly [3, 2, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4113, 4127, 4113, 4113, 4113, 4113, 3, 4113, 4113, 4113, 4113, 4113];
        readonly at: {
            readonly '7 11 0 0 0 0': "translate(-1.38 0) scale(1.028 1)";
            readonly '7 11 0 1 0 0': "translate(-1.38 0) scale(1.028 1)";
            readonly '7 14 1 1 0 0': "translate(-0.82 0) scale(1.017 1)";
            readonly '7 18 0 0 0 0': "translate(-5.8 0) scale(1.116 1)";
            readonly '7 18 0 1 0 0': "translate(-5.8 0) scale(1.116 1)";
            readonly '7 18 1 1 0 0': "translate(-5.8 0) scale(1.116 1)";
            readonly '7 25 0 0 0 0': "translate(9.72 0) scale(0.806 1)";
            readonly '7 25 0 0 0 1': "translate(-0.25 3.6) scale(1.008 1)";
            readonly '7 25 0 0 1 0': "translate(9.72 0) scale(0.806 1)";
            readonly '7 25 0 0 1 1': "translate(-0.25 0) scale(1.008 1)";
            readonly '7 30 0 0 0 0': "translate(12.74 0) scale(0.745 1)";
            readonly '8 12 0 0 0 0': "translate(0 -0.34)";
            readonly '8 12 0 1 0 0': "translate(0 -0.34)";
            readonly '8 12 1 1 0 0': "translate(0 -0.34)";
            readonly '8 17 0 0 0 0': "translate(0.8 -1.03)";
            readonly '8 17 0 1 0 0': "translate(0.8 -1.03)";
            readonly '8 17 1 1 0 0': "translate(0.8 -1.03)";
            readonly '8 25 0 0 1 1': "translate(-2.26 2.32)";
            readonly '8 30 0 0 0 0': "translate(-1.61 0.69)";
            readonly '8 30 0 0 0 1': "translate(0.25 -0.63)";
            readonly '9 12 0 0 0 0': "translate(0.2 -0.17)";
            readonly '9 12 0 1 0 0': "translate(0.2 -0.17)";
            readonly '9 12 1 1 0 0': "translate(0.2 -0.17)";
            readonly '9 16 0 0 0 0': "translate(-0.4 -1.2)";
            readonly '9 16 0 1 0 0': "translate(-0.4 -1.2)";
            readonly '9 16 1 1 0 0': "translate(-0.4 -1.2)";
            readonly '9 17 0 0 0 0': "translate(-1.81 -2.92)";
            readonly '9 17 0 1 0 0': "translate(-1.81 -2.92)";
            readonly '9 17 1 1 0 0': "translate(-1.81 -2.92)";
            readonly '9 25 0 0 0 0': "translate(-2.81 0.51)";
            readonly '9 25 0 0 1 0': "translate(-2.81 1.37)";
            readonly '9 25 0 1 0 0': "translate(-0.2 0.17)";
            readonly '9 30 0 0 0 0': "translate(-6.43 0.51)";
            readonly '9 30 0 0 0 1': "translate(-1 -2.96)";
            readonly '10 16 0 0 0 0': "translate(-0.4 -0.51)";
            readonly '10 16 0 1 0 0': "translate(-0.4 -0.51)";
            readonly '10 16 1 1 0 0': "translate(-0.4 -0.51)";
            readonly '10 17 0 0 0 0': "translate(-0.6 -0.69)";
            readonly '10 17 0 1 0 0': "translate(-0.6 -0.69)";
            readonly '10 17 1 1 0 0': "translate(-0.6 -0.69)";
            readonly '10 25 0 0 0 0': "translate(4.82 -4.8)";
            readonly '10 25 0 0 0 1': "translate(-4.77 -2.75)";
            readonly '10 25 0 0 1 1': "translate(12.81 -9.29)";
            readonly '10 26 0 0 0 0': "translate(0.2 -2.23)";
            readonly '10 26 0 1 0 0': "translate(0.2 -2.23)";
            readonly '10 26 1 1 0 0': "translate(0.2 -2.23)";
            readonly '10 30 0 0 0 0': "translate(6.23 -0.34)";
            readonly '10 30 0 0 0 1': "translate(-0.75 -2.75)";
            readonly '12 11 0 0 0 0': "translate(-0.67 0) scale(1.008 1)";
            readonly '12 11 0 1 0 0': "translate(-0.67 0) scale(1.008 1)";
            readonly '12 18 0 0 0 0': "translate(-3.26 0) scale(1.041 1)";
            readonly '12 18 0 1 0 0': "translate(-3.26 0) scale(1.041 1)";
            readonly '12 18 1 1 0 0': "translate(-3.26 0) scale(1.041 1)";
            readonly '12 25 0 0 0 0': "translate(8.48 0) scale(0.894 1)";
            readonly '12 25 0 0 1 0': "translate(8.48 0) scale(0.894 1)";
            readonly '12 30 0 0 0 0': "translate(9.94 0) scale(0.876 1)";
            readonly '15 13 0 0 0 0': "translate(0 2.2)";
            readonly '15 13 0 1 0 0': "translate(0 2.2)";
            readonly '15 13 1 1 0 0': "translate(0 2.2)";
            readonly '15 14 0 0 0 0': "translate(0 2.2)";
            readonly '15 14 0 1 0 0': "translate(0 2.2)";
            readonly '15 14 1 1 0 0': "translate(0 2.2)";
            readonly '15 15 0 0 0 0': "translate(0 2.2)";
            readonly '15 15 0 1 0 0': "translate(0 2.2)";
            readonly '15 15 1 1 0 0': "translate(0 2.2)";
            readonly '15 25 0 0 0 0': "translate(5 3.4) scale(0.9)";
            readonly '15 25 0 0 1 0': "translate(9 6.4) scale(0.82)";
            readonly '15 30 0 0 0 0': "translate(10 8.4) scale(0.8)";
            readonly '15 30 0 0 0 1': "translate(0 2)";
            readonly '19 11 0 0 0 0': "translate(-1.36 0) scale(1.027 1)";
            readonly '19 11 0 1 0 0': "translate(-1.36 0) scale(1.027 1)";
            readonly '19 18 0 0 0 0': "translate(-4.32 0) scale(1.086 1)";
            readonly '19 18 0 1 0 0': "translate(-4.32 0) scale(1.086 1)";
            readonly '19 18 1 1 0 0': "translate(-4.32 0) scale(1.086 1)";
            readonly '19 25 0 0 0 0': "translate(10.08 0) scale(0.799 1)";
            readonly '19 25 0 0 1 0': "translate(10.08 0) scale(0.799 1)";
            readonly '19 30 0 0 0 0': "translate(12.45 0) scale(0.751 1)";
            readonly '19 30 0 0 0 1': "translate(0 2.2)";
        };
    };
    readonly ball: {
        readonly size: readonly [36, 36, 2];
        readonly none: null;
        readonly at: {
            readonly '15 10 0': readonly [readonly [-2, 2.1, 1]];
            readonly '15 11 0': readonly [readonly [0, 0.7, 1]];
            readonly '15 13 0': readonly [readonly [-5, 3.5, 1]];
            readonly '15 14 0': readonly [readonly [6.5, 3.5, 0.9]];
            readonly '15 14 1': readonly [readonly [0, 1.7, 1]];
            readonly '15 15 0': readonly [readonly [0, 1.9, 1]];
            readonly '15 18 0': readonly [readonly [-3, 3.5, 0.9]];
            readonly '15 28 0': readonly [readonly [2, 2.1, 1]];
            readonly '15 35 0': readonly [readonly [-2.5, 3, 1]];
            readonly '16 10 0': readonly [readonly [3, 0.8, 1], readonly [0, 0, 1]];
            readonly '16 13 0': readonly [readonly [7.8, 1.4, 1], readonly [-0.6, 0.2, 1]];
            readonly '16 14 0': readonly [readonly [5.6, 1.4, 1], readonly [-5.6, 1.4, 1]];
            readonly '16 18 0': readonly [readonly [3.2, 0.8, 1], readonly [-3.2, 0.8, 1]];
            readonly '16 28 0': readonly [readonly [0, 0, 1], readonly [-3, 0.8, 1]];
            readonly '16 35 0': readonly [readonly [4.2, 1.1, 1], readonly [0, 0, 1]];
            readonly '25 10 0': readonly [readonly [-2, 2.1, 1]];
            readonly '25 11 0': readonly [readonly [0, 0.7, 1]];
            readonly '25 13 0': readonly [readonly [-5, 3.5, 1]];
            readonly '25 14 0': readonly [readonly [6.5, 3.5, 0.9]];
            readonly '25 14 1': readonly [readonly [0, 1.7, 1]];
            readonly '25 15 0': readonly [readonly [0, 1.9, 1]];
            readonly '25 18 0': readonly [readonly [-3, 3.5, 0.9]];
            readonly '25 28 0': readonly [readonly [2, 2.1, 1]];
            readonly '25 35 0': readonly [readonly [-2.5, 3, 1]];
            readonly '34 10 0': readonly [readonly [-2, 2.5, 1]];
            readonly '34 11 0': readonly [readonly [0, 1, 1]];
            readonly '34 13 0': readonly [readonly [-6, 3.5, 1]];
            readonly '34 14 0': readonly [readonly [7.5, 3.5, 0.9]];
            readonly '34 14 1': readonly [readonly [0, 0.8, 1]];
            readonly '34 15 0': readonly [readonly [0, 2.2, 1]];
            readonly '34 18 0': readonly [readonly [-3, 3.5, 0.9]];
            readonly '34 28 0': readonly [readonly [2, 2.5, 1]];
            readonly '34 31 0': readonly [readonly [0, 0.5, 1]];
            readonly '34 35 0': readonly [readonly [-2.5, 3.4, 1]];
        };
    };
    readonly hood: {
        readonly size: readonly [22, 36, 10];
        readonly none: 0;
        readonly at: {
            readonly '5 5 1': 3;
            readonly '5 5 3': 3;
            readonly '5 5 5': 3;
            readonly '5 13 0': 3;
            readonly '5 13 8': 3;
            readonly '5 14 0': 3;
            readonly '5 14 1': 3;
            readonly '5 14 2': 3;
            readonly '5 14 3': 3;
            readonly '5 14 4': 3;
            readonly '5 14 5': 3;
            readonly '5 14 6': 3;
            readonly '5 14 7': 3;
            readonly '5 14 8': 3;
            readonly '5 14 9': 3;
            readonly '5 31 0': 1;
            readonly '5 31 1': 1;
            readonly '5 31 3': 1;
            readonly '5 31 4': 1;
            readonly '5 31 5': 1;
            readonly '5 31 8': 1;
        };
    };
};
