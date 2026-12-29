// Codes written before d2f7d87 (Release 16 too): an archipelago town generated and then raised or broken was saved against stale grove spots, and a fresh load refused it (islandcode.ts `readable`).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MAX_FLOORS } from '../config';
import { LAND, SHALLOW, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { makeRng } from '../grid/rng';
import { levelsFor, makeWorldGrid } from '../grid/worldgrid';
import { setTheme } from '../theme';
import { bayTheme } from '../theme/bay';
import { cloudTheme } from '../theme/cloud';
import { activeWorld, setActiveWorld } from '../theme/registry';
import { applyIsland, applyLand, encodeIslandNow, readable, unpack, type IslandState, type Unpacked } from './islandcode';
import { forgetSpots, primeSpots } from './props';

/** Written by the game before d2f7d87: found by the test swarm (tester 23, Cloudrest, round 5). */
const SWARM = 'ERJV-BMNT-EADT-EAZT-BTYT-YMC5-C7F7-E23K-PFTB-153S-8A5M-JESA-MZXB-CYTM-35CD-3G2N-AT5B-WFPQ-9BBP-CQAF-ZEAG-DTHG-AWVA-8JBH-AXGD-JBDJ-BTVX-C4MX-VBJY-MYJE-5YMY-AWMY-MYJE-VYMY-AWMY-AZJA-18EY-MB9Y-MYJG-VKMK-EYMG-MYMX-AYMX-VXBS-MYAX-KYJS-MYMX-C4MY-MTXY-MD5X-VYMY-MA3Y-MVMY-AJMQ-A4MY-MQGT-5YMY-JCCT-FFMX-AJJY-MXBQ-MYGT-BJVY-JH5X-AV5Y-JGMY-MYBF-MAM4-MAVX-DFDX-AJVY-CXMT-3UVA-CPAD-QUTA-BTDT-HVDT-QUAB-AAVU-3BBD-HPJA-JAHE-JCJA-AXZN-FUTC-HK3A-4EYM-NCHJ-AAB3-PPAU-VRTT-ASCY-MU3A-33B4-FT7P-ABUG-AXRA-MDTD-VU5A-AAJR-AMKT-BUTA-G33B-U3BJ-RAXG-3TAT-ARKB-3BMG-AHBJ-3AC7-ZMHA-BKHE-ZCDT-CNER-HADF-DTAN-FUTA-XPAW-33BA-TB3C-AXKJ-8ATA-TVVU-3BAJ-VGAC-V35A-AA4P-QBAA-7PAR-GGTT-ARGA-BEPA-AEMX-CTRA-CDTB-VBQD-AGHA-DDAH-UDTA-R2JA-ABQ3-AYA5-VU3A-4J7A-PZKK-RGRA-9K4F-E37A-PTQK-PQAT-A37B-PPAJ-7AMP-AJ8A-TA7P-AAVD-TCBC-DTBD-TAHB-3A4J-7AUT-T9GT-AAGG-AGNF-DXEA-D3T3-BKNT-QFTU-3ABJ-HABB-3AU5-AAA4-B9GA-ERAZ-GAER-ASAR-V33D-MGAW-DTA3-7A37-APXR-AAXH-ADFU-TDDT-AHKM-ZMHA-DYUT-FDTB-34B5-JCJH-ACHA-BKJ7-APTQ-4DKJ-7AFE-CJT7-RADD-TA37-ACKP-ZMHA-GHAE-KV4J-7AJ7-AATD-TBDT-ACCK-J3BU-3AGD-TDKT-BDTA-XTN4-CY5A-AACX-QATA-7QAA-AAKT-7AUR-NFUT-DDTA-EVAW-V4FE-CEG3-TATA-JPFJ-7AJ7-ABMG-AERA-KPQA-AABP-WUDT-D3U3-B7BX-RAGJ-VJZM-HAHE-MHAA-HPT5-HJAA-ANVM-GAER-AMUT-GCTE-TAAE-J7AU-VGAN-DXAA-AMHA-KB3A-HVMM-HAA3-RA7R-AJ8D-ANDA-K4CJ-3ABZ-HADE-BFVF-EAUB-3BU3-BGV4-PPAW-B3AG-UTCM-HACH-ACHA-DDJE-AGCJ-ACFK-FU3M-GAGJ-NV4J-8ATA-T9VU-5AAA-AVB3-AFDT-CBND-TFDT-B3JR-AATH-AB7F-DACH-AETR-AAM3-HTBJ-DTAE-33BB-GHAE-GJ7B-BPRA-JVHA-FAVA-AJPA-ZHAC-WAJQ-UTC3-7ADB-3AMM-YUTC-7T5H-ADF4-3AFK-PAD7-UABP-5ABZ-QTBN-AACG-4AB7-CAP8-AA4A-ABWM-AVAA-HAR3-AP44-ACF7-A';
/** Written by Release 16 (c540812): raised or broken, then generated, then raised or broken again. */
const R16_LATE = 'ERJV-AAAG-ZFG4-CBDA-DMJK-TK31-UZC7-ARSA-KTCU-3HBT-CKCD-T63D-T7AR-KBAB-NFTC-QJTA-G9EA-DRA7-T78A-8JAE-85GH-ACHT-SB3A-U3A3-3CAR-CGAH-A5NB-DTCH-PJ7A-AXDT-DV7J-7APX-RAAM-B3B3-3AYJ-7APZ-GARG-AGGA-AMJ3-D33D-4EHA-AEXV-V35A-AA4P-ZNEC-VGAB-A7AT-W333-AJRA-CDTA-CRND-AHAX-AMFM-WUTA-CWBK-B3RT-JAJP-4HEG-33AG-UTEG-U3AG-VBCH-JAAA-EA7A-PTEG-NERC-JAAN-DADT-EKCJ-3AC7-PAYD-ACHJ-AADD-APCK-DAF4-MPAT-TV35-AAA4-EHJJ-AHDA-RHAD-EG33-BRGT-JARJ-DNDA-EVJC-MHAF-U3BB-7HAH-DADD-JAAD-EJHJ-AADF-DXAA-AT8A-AABA-RAER-AK7A-VHAG-HADD-AEE7-UAPA-BXRA-GMHA-CHAC-HAJF-EZKK-J7AJ-PABJ-GACT-UPT7-HAEZ-GAGA-GPPA-EHAB-B3AB-VHAE-HA7A-BPRT-JAQN-FDTB-BEAA-4PPA-7TNB-3AEB-XAAB-BTBK-TAVZ-GAHA-GT7A-CB3C-U3CK-JCDF-DTBV-U5AA-AEVE-DTAB-4DTH-DTBD-TDVR-J5MY-UTAB-8VBU-FVU3-BU3C-BDFD-XCAD-VMJM-M4MP-AXWA-JF7T-THAE-XRAX-RACU-TCXZ-J5GA-VDTB-VPRA-A2DA-DFDX-CAC3-7ATJ-XTEP-MDJA-ABB3-BDPZ-MHAD-E7PA-AZDT-CT7A-37BP-VMEB-TECM-KKAK-37BJ-7AWB-3BE3-CT7A-A3UT-DV4A-3M4A-6DTB-UTCC-GNFU-TA7T-UDAC-HANW-AAF3-7AAV-DTAD-JRAV-DTBU-TCH4-D4AU-DTDD-TAEK-FEPH-AETG-ACDT-CXXR-ABPP-AAYV-4CB3-BMGA-7RAE-RAKE-T5HA-BB3A-B4DA-FU3B-DEPA-U7RA-BAPA-B9JF-EPA3-7A7V-VDT7-AUAR-AGGA-TS33-BHDT-CHJ3-DGBE-AARK-B3AF-DXCA-CKDJ-JAFA-3ARM-CJAC-RHAD-DAFK-CU3B-JRAB-PTVH-APXR-AGK4-GHAA-EE2C-JBNJ-AHVR-ADHX-AFFX-AE7J-AQCJ-AHGX-AC7Y-AK3A-CWBA-A69A-BFCA-B52A-AJJ5-AFFA-AEEN';

const was = activeWorld().id;
beforeAll(() => { setTheme(cloudTheme); setActiveWorld('cloudrest'); });
afterAll(() => { setTheme(bayTheme); setActiveWorld(was); });

const spareOf = (u: Unpacked) => (): IslandState => {
  const grid = makeWorldGrid(u.seed, !u.arch);
  applyLand(u, grid);
  return { seed: u.seed, gen: -1, treeSeed: u.seed, grid, occ: new Occupancy(grid, MAX_FLOORS, levelsFor(grid, u.seed)), planted: new Map(), fields: new Set(), names: new Map(), signs: new Map(), stories: new Map() };
};
const open = async (code: string) => {
  const u = await unpack(code), r = readable(u, spareOf(u)), s = spareOf(u)();
  applyIsland(r, s);
  return { u, r, s };
};

describe('broken archipelago codes of older releases', () => {
  it('the normal reading refuses it, the stale grove spots restore it exactly', async () => {
    const u = await unpack(SWARM);
    expect(() => applyIsland(u, spareOf(u)())).toThrow();
    const { r, s } = await open(SWARM);
    expect(r.old).toBe('spots');
    expect(s.occ.sound()).toBe(true);
    // the old writer, played again: the same town against the same stale spots is the same text, character for character
    primeSpots(s.grid, vertexNeighbors(s.grid), s.gen, Uint8Array.from(s.grid.islands!.base, (l) => (l ? LAND : SHALLOW)));
    expect(encodeIslandNow(s)).toBe(SWARM);
    forgetSpots(s.grid);
    // and what is saved from now on loads the plain way
    const next = await open(encodeIslandNow(s));
    expect(next.r.old).toBeUndefined();
    expect(encodeIslandNow(next.s)).toBe(encodeIslandNow(s));
  }, 120_000);

  it('where the earlier land is not in the code, what is sound is kept', async () => {
    const { r, s } = await open(R16_LATE);
    expect(r.old).toBe('salvage');
    expect(s.occ.sound()).toBe(true);
    let built = 0;
    for (let v = 0; v < s.grid.vertexCount; v++) if (s.occ.floors(v) > 0) built++;
    expect(built).toBeGreaterThan(20);
  }, 120_000);

  it('garbage and cut codes are still refused', async () => {
    const rng = makeRng(5), abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', text = (n: number) => Array.from({ length: n }, () => abc[Math.floor(rng() * abc.length)]).join(''), head = SWARM.replace(/-/g, '').slice(0, 24);
    const bad = [...Array.from({ length: 40 }, () => head + text(60 + Math.floor(rng() * 600))), ...Array.from({ length: 12 }, (_, i) => SWARM.slice(0, 40 + i * 120)), SWARM + 'AAAA', R16_LATE.slice(0, -40)];
    let opened = 0;
    for (const c of bad) {
      try { await open(c); opened++; } catch { /* refused */ }
    }
    expect(opened).toBe(0);
  }, 300_000);
});
