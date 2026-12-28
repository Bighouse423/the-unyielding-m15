// ===== fndS74a: Continuous enemy and boss animation =====
// Rebuilds derived enemy animation frames once, from the original base sprite, using smooth inverse-mapped fields.
// Existing texture names, dimensions, pixel scale and ground anchors are retained.
// ?fndS74=0 disables this module completely.
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search);
  const M = window.FNDS74 = { v: 'fndS76a', on: false, err: [], n: { baked: 0, copied: 0, fallback: 0, armed: 0 }, ms: 0 };
  if (Q.get('fndS74') === '0') return;
  if (typeof Engine === 'undefined' || !Engine.tex || typeof EDEF === 'undefined') return;
  M.on = true;

  const T = Engine.tex, TAU = Math.PI * 2;

  // Exact fndr21/fndr24 output sizes, recorded once from the current bakers.
  // fndS74 rebuilds these frames from the base sprite, so the old pixel render is skipped.
  const DIMS = Object.create(null);
  {
    const packed = {
      "s_acolyte": "r21d1:92,130;r21d2:108,130;r21d3:126,130;r21d4:129,130;r21g0:90,130;r21g10:86,131;r21g11:88,130;r21g1:92,130;r21g2:92,131;r21g3:90,131;r21g4:86,131;r21g5:88,130;r21g6:90,130;r21g7:92,130;r21g8:90,130;r21g9:88,131;r21gs:86,130;r21h0:90,130;r21h1:104,130;r21idle:86,130;r21r0:98,130;r21r1:98,130;r21r2:94,130;r21s12:90,130;r21s1:86,131;r21s23:98,130;r21s2:96,130;r21s3:100,130;r21u0:86,131;r21u15:106,133;r21u1:98,132;r21u2:114,135;r21w0:86,131;r21w10:90,131;r21w11:88,131;r21w1:88,131;r21w2:90,130;r21w3:92,130;r21w4:90,130;r21w5:88,131;r21w6:86,131;r21w7:88,131;r21w8:90,131;r21w9:90,130",
      "s_alphawolf": "r24d1:262,210;r24d2:220,206;r24d3:190,206;r24d4:184,206;r24d5:286,206;r24g0:162,206;r24g10:170,206;r24g11:164,206;r24g1:166,206;r24g2:170,206;r24g3:172,207;r24g4:172,206;r24g5:166,206;r24g6:160,206;r24g7:166,206;r24g8:170,206;r24g9:172,207;r24gs:160,206;r24h0:190,206;r24h1:220,207;r24idle:168,206;r24ov.r0:160,206;r24ov.r1:160,206;r24ov.r2:160,206;r24ov.s12:256,206;r24ov.s1:298,207;r24ov.s23:160,206;r24ov.s2:180,206;r24ov.s3:160,206;r24ov.u0:248,208;r24ov.u15:298,239;r24ov.u1:298,212;r24ov.u2:174,275;r24swL.r0:190,206;r24swL.r1:160,206;r24swL.r2:160,206;r24swL.s12:180,206;r24swL.s1:298,206;r24swL.s23:208,206;r24swL.s2:200,206;r24swL.s3:218,206;r24swL.u0:250,206;r24swL.u15:298,209;r24swL.u1:298,206;r24swL.u2:298,235;r24swR.r0:188,206;r24swR.r1:168,206;r24swR.r2:164,206;r24swR.s12:180,206;r24swR.s1:298,206;r24swR.s23:208,206;r24swR.s2:200,206;r24swR.s3:218,206;r24swR.u0:244,206;r24swR.u15:298,209;r24swR.u1:298,206;r24swR.u2:298,235;r24th.r0:200,206;r24th.r1:180,206;r24th.r2:170,206;r24th.s12:298,214;r24th.s1:286,216;r24th.s23:272,206;r24th.s2:298,211;r24th.s3:220,206;r24th.u0:182,206;r24th.u15:234,206;r24th.u1:210,206;r24th.u2:256,206;r24w0:160,206;r24w1:162,206;r24w2:162,207;r24w3:162,206;r24w4:160,206;r24w5:162,206;r24w6:162,207;r24w7:162,206",
      "s_azombie": "r21d1:102,143;r21d2:102,143;r21d3:116,143;r21d4:130,143;r21g0:102,143;r21g10:102,143;r21g11:102,143;r21g1:108,143;r21g2:108,143;r21g3:102,144;r21g4:102,144;r21g5:102,143;r21g6:102,143;r21g7:106,143;r21g8:106,143;r21g9:102,143;r21gs:102,143;r21h0:136,143;r21h1:154,143;r21idle:110,144;r21r0:106,143;r21r1:102,143;r21r2:102,143;r21s12:154,143;r21s1:154,143;r21s23:102,143;r21s2:102,143;r21s3:116,143;r21u0:154,143;r21u15:154,143;r21u1:154,143;r21u2:154,160;r21w0:102,144;r21w10:102,144;r21w11:102,144;r21w1:120,144;r21w2:132,143;r21w3:136,143;r21w4:132,143;r21w5:120,144;r21w6:102,144;r21w7:102,144;r21w8:102,144;r21w9:102,143",
      "s_bat": "r21d1:90,75;r21d2:92,75;r21d3:96,75;r21d4:98,75;r21g0:82,86;r21g10:82,81;r21g11:82,85;r21g1:82,85;r21g2:82,81;r21g3:82,75;r21g4:92,75;r21g5:98,75;r21g6:98,75;r21g7:98,75;r21g8:92,75;r21g9:82,75;r21h0:86,82;r21h1:86,85;r21idle:96,75;r21r0:82,79;r21r1:82,80;r21r2:82,79;r21s12:82,80;r21s1:82,80;r21s23:82,79;r21s2:82,79;r21s3:82,78;r21u0:92,75;r21u15:100,75;r21u1:98,75;r21u2:100,75;r21w0:96,75;r21w10:90,75;r21w11:96,75;r21w1:96,75;r21w2:90,75;r21w3:82,75;r21w4:82,78;r21w5:82,82;r21w6:82,83;r21w7:82,84;r21w8:82,82;r21w9:82,77",
      "s_colossus": "r24d1:230,180;r24d2:180,178;r24d3:160,178;r24d4:154,178;r24d5:258,178;r24g0:138,178;r24g10:146,179;r24g11:142,178;r24g1:142,178;r24g2:144,179;r24g3:146,180;r24g4:144,179;r24g5:142,178;r24g6:138,178;r24g7:142,178;r24g8:146,179;r24g9:146,180;r24gs:138,178;r24h0:156,178;r24h1:174,178;r24idle:140,178;r24ov.r0:138,178;r24ov.r1:138,178;r24ov.r2:138,178;r24ov.s12:286,178;r24ov.s1:304,180;r24ov.s23:142,178;r24ov.s2:168,178;r24ov.s3:138,178;r24ov.u0:260,179;r24ov.u15:280,233;r24ov.u1:304,182;r24ov.u2:160,265;r24swL.r0:226,178;r24swL.r1:192,178;r24swL.r2:164,178;r24swL.s12:160,178;r24swL.s1:300,178;r24swL.s23:238,178;r24swL.s2:208,178;r24swL.s3:266,178;r24swL.u0:222,178;r24swL.u15:304,178;r24swL.u1:304,178;r24swL.u2:304,204;r24swR.r0:226,178;r24swR.r1:194,178;r24swR.r2:166,178;r24swR.s12:160,178;r24swR.s1:298,178;r24swR.s23:238,178;r24swR.s2:208,178;r24swR.s3:266,178;r24swR.u0:222,178;r24swR.u15:304,178;r24swR.u1:304,178;r24swR.u2:304,206;r24th.r0:138,178;r24th.r1:152,178;r24th.r2:146,178;r24th.s12:138,181;r24th.s1:138,180;r24th.s23:138,179;r24th.s2:138,181;r24th.s3:138,178;r24th.u0:158,178;r24th.u15:206,178;r24th.u1:182,178;r24th.u2:236,178;r24w0:138,178;r24w1:140,179;r24w2:140,180;r24w3:140,179;r24w4:138,178;r24w5:140,179;r24w6:140,180;r24w7:140,179",
      "s_fzombie": "r21d1:100,123;r21d2:100,123;r21d3:100,123;r21d4:100,123;r21g0:100,123;r21g10:100,123;r21g11:100,123;r21g1:100,123;r21g2:100,123;r21g3:100,123;r21g4:100,123;r21g5:100,123;r21g6:100,123;r21g7:102,123;r21g8:102,123;r21g9:100,123;r21gs:100,123;r21h0:112,123;r21h1:126,123;r21idle:100,123;r21r0:100,123;r21r1:100,123;r21r2:100,123;r21s12:100,124;r21s1:128,124;r21s23:100,123;r21s2:100,123;r21s3:100,123;r21u0:120,123;r21u15:138,123;r21u1:134,123;r21u2:132,123;r21w0:100,123;r21w10:112,123;r21w11:106,123;r21w1:102,123;r21w2:106,123;r21w3:108,123;r21w4:106,123;r21w5:102,123;r21w6:100,123;r21w7:106,123;r21w8:112,123;r21w9:114,123",
      "s_ghost": "r21d1:74,137;r21d2:74,137;r21d3:74,137;r21d4:74,137;r21g0:74,137;r21g10:74,137;r21g11:74,137;r21g1:74,137;r21g2:74,138;r21g3:76,139;r21g4:76,138;r21g5:76,137;r21g6:74,137;r21g7:74,137;r21g8:74,137;r21g9:74,137;r21h0:88,137;r21h1:104,137;r21idle:82,137;r21r0:74,137;r21r1:74,137;r21r2:74,137;r21s12:74,137;r21s1:98,138;r21s23:74,137;r21s2:74,137;r21s3:74,137;r21u0:92,138;r21u15:121,142;r21u1:110,139;r21u2:121,144;r21w0:82,137;r21w10:76,138;r21w11:80,137;r21w1:80,137;r21w2:76,137;r21w3:74,137;r21w4:74,137;r21w5:74,137;r21w6:74,137;r21w7:74,137;r21w8:74,138;r21w9:74,138",
      "s_hellalpha": "r24ca.r0:188,170;r24ca.r1:182,170;r24ca.r2:182,170;r24ca.s12:186,170;r24ca.s1:182,170;r24ca.s23:196,170;r24ca.s2:196,170;r24ca.s3:196,170;r24ca.u0:184,171;r24ca.u15:184,175;r24ca.u1:186,174;r24ca.u2:184,177;r24d1:184,171;r24d2:194,170;r24d3:198,170;r24d4:182,170;r24d5:182,170;r24g0:202,170;r24g10:194,170;r24g11:200,170;r24g1:198,170;r24g2:192,170;r24g3:182,170;r24g4:182,170;r24g5:182,170;r24g6:182,170;r24g7:182,170;r24g8:182,170;r24g9:182,170;r24gs:182,170;r24h0:184,170;r24h1:188,170;r24idle:182,170;r24ov.r0:214,170;r24ov.r1:202,170;r24ov.r2:192,170;r24ov.s12:228,185;r24ov.s1:222,184;r24ov.s23:232,177;r24ov.s2:234,187;r24ov.s3:224,170;r24ov.u0:186,170;r24ov.u15:194,170;r24ov.u1:190,170;r24ov.u2:198,170;r24th.r0:210,170;r24th.r1:204,170;r24th.r2:188,170;r24th.s12:200,170;r24th.s1:190,170;r24th.s23:214,170;r24th.s2:212,170;r24th.s3:216,170;r24th.u0:184,170;r24th.u15:190,170;r24th.u1:188,170;r24th.u2:192,171;r24w0:182,171;r24w1:190,170;r24w2:194,170;r24w3:190,170;r24w4:182,171;r24w5:182,170;r24w6:182,170;r24w7:182,170",
      "s_imp": "r21d1:92,89;r21d2:90,89;r21d3:90,89;r21d4:90,89;r21g0:92,98;r21g10:90,93;r21g11:90,97;r21g1:90,97;r21g2:90,93;r21g3:90,89;r21g4:94,89;r21g5:96,89;r21g6:96,89;r21g7:96,89;r21g8:94,89;r21g9:90,89;r21h0:92,89;r21h1:96,89;r21idle:96,89;r21r0:94,94;r21r1:94,93;r21r2:92,91;r21s12:94,94;r21s1:92,92;r21s23:92,96;r21s2:92,96;r21s3:92,95;r21u0:98,89;r21u15:96,92;r21u1:98,91;r21u2:92,93;r21w0:96,89;r21w10:96,90;r21w11:96,89;r21w1:96,89;r21w2:96,89;r21w3:90,89;r21w4:90,89;r21w5:90,93;r21w6:92,96;r21w7:90,97;r21w8:90,96;r21w9:90,91",
      "s_lich": "r24ca.r0:172,228;r24ca.r1:166,228;r24ca.r2:166,228;r24ca.s12:216,232;r24ca.s1:224,237;r24ca.s23:196,228;r24ca.s2:202,228;r24ca.s3:192,228;r24ca.u0:184,231;r24ca.u15:224,243;r24ca.u1:208,236;r24ca.u2:228,250;r24d1:218,241;r24d2:212,228;r24d3:200,228;r24d4:218,228;r24d5:228,228;r24g0:166,228;r24g10:176,229;r24g11:172,228;r24g1:168,228;r24g2:168,230;r24g3:170,232;r24g4:168,230;r24g5:168,228;r24g6:166,228;r24g7:172,228;r24g8:176,229;r24g9:178,231;r24gs:166,228;r24h0:178,228;r24h1:190,228;r24idle:166,228;r24ov.r0:172,228;r24ov.r1:166,228;r24ov.r2:166,228;r24ov.s12:212,235;r24ov.s1:268,246;r24ov.s23:176,228;r24ov.s2:172,228;r24ov.s3:178,228;r24ov.u0:202,234;r24ov.u15:254,254;r24ov.u1:238,243;r24ov.u2:262,264;r24th.r0:202,228;r24th.r1:200,228;r24th.r2:170,228;r24th.s12:186,228;r24th.s1:186,228;r24th.s23:202,228;r24th.s2:200,228;r24th.s3:204,228;r24th.u0:180,228;r24th.u15:212,232;r24th.u1:196,228;r24th.u2:228,234;r24w0:166,230;r24w1:168,229;r24w2:168,228;r24w3:168,229;r24w4:166,229;r24w5:168,229;r24w6:170,228;r24w7:168,229",
      "s_m13blackbaron": "r24d1:168,228;r24d2:202,226;r24d3:208,226;r24d4:224,226;r24d5:196,226;r24g0:164,226;r24g10:158,228;r24g11:160,226;r24g1:168,226;r24g2:168,226;r24g3:166,228;r24g4:162,228;r24g5:158,226;r24g6:158,226;r24g7:158,226;r24g8:158,229;r24g9:158,230;r24gs:158,226;r24h0:162,226;r24h1:170,226;r24idle:160,226;r24ov.r0:158,226;r24ov.r1:158,226;r24ov.r2:178,226;r24ov.s12:170,226;r24ov.s1:178,226;r24ov.s23:158,226;r24ov.s2:158,226;r24ov.s3:158,226;r24ov.u0:160,227;r24ov.u15:158,229;r24ov.u1:160,228;r24ov.u2:160,230;r24swL.r0:166,226;r24swL.r1:162,226;r24swL.r2:166,226;r24swL.s12:160,227;r24swL.s1:166,226;r24swL.s23:164,229;r24swL.s2:162,229;r24swL.s3:170,228;r24swL.u0:166,226;r24swL.u15:184,226;r24swL.u1:174,226;r24swL.u2:192,226;r24swR.r0:190,226;r24swR.r1:184,226;r24swR.r2:172,226;r24swR.s12:166,226;r24swR.s1:164,227;r24swR.s23:186,226;r24swR.s2:182,226;r24swR.s3:196,226;r24swR.u0:158,227;r24swR.u15:178,231;r24swR.u1:172,229;r24swR.u2:184,233;r24th.r0:160,226;r24th.r1:162,226;r24th.r2:160,226;r24th.s12:158,226;r24th.s1:158,236;r24th.s23:160,226;r24th.s2:158,226;r24th.s3:160,226;r24th.u0:158,232;r24th.u15:162,248;r24th.u1:158,240;r24th.u2:164,256;r24w0:158,226;r24w1:160,227;r24w2:160,228;r24w3:160,227;r24w4:158,226;r24w5:158,227;r24w6:158,228;r24w7:158,227",
      "s_matriarch": "r24ca.r0:202,198;r24ca.r1:202,198;r24ca.r2:202,198;r24ca.s12:202,198;r24ca.s1:202,199;r24ca.s23:202,198;r24ca.s2:202,198;r24ca.s3:202,198;r24ca.u0:214,201;r24ca.u15:240,209;r24ca.u1:228,205;r24ca.u2:250,212;r24d1:202,198;r24d2:230,198;r24d3:252,198;r24d4:260,198;r24d5:202,198;r24g0:250,209;r24g10:228,205;r24g11:246,208;r24g1:246,208;r24g2:228,205;r24g3:202,198;r24g4:202,198;r24g5:202,198;r24g6:202,198;r24g7:202,198;r24g8:202,198;r24g9:202,198;r24gs:202,198;r24h0:202,198;r24h1:202,198;r24idle:206,198;r24ov.r0:202,198;r24ov.r1:202,198;r24ov.r2:202,198;r24ov.s12:256,202;r24ov.s1:258,208;r24ov.s23:220,198;r24ov.s2:254,198;r24ov.s3:202,198;r24ov.u0:222,205;r24ov.u15:258,217;r24ov.u1:246,211;r24ov.u2:260,224;r24w0:218,201;r24w1:214,199;r24w2:202,198;r24w3:202,198;r24w4:202,198;r24w5:202,198;r24w6:202,200;r24w7:214,202",
      "s_minotaur": "r24ca.r0:150,212;r24ca.r1:150,212;r24ca.r2:150,212;r24ca.s12:178,212;r24ca.s1:270,213;r24ca.s23:150,212;r24ca.s2:150,212;r24ca.s3:150,212;r24ca.u0:218,213;r24ca.u15:296,216;r24ca.u1:296,214;r24ca.u2:238,250;r24d1:294,218;r24d2:260,212;r24d3:262,212;r24d4:270,212;r24d5:296,212;r24g0:152,212;r24g10:152,214;r24g11:154,212;r24g1:158,212;r24g2:166,213;r24g3:170,214;r24g4:168,213;r24g5:158,212;r24g6:150,212;r24g7:150,212;r24g8:150,213;r24g9:152,214;r24gs:150,212;r24h0:170,213;r24h1:194,212;r24idle:152,212;r24ov.r0:150,212;r24ov.r1:154,212;r24ov.r2:152,212;r24ov.s12:212,212;r24ov.s1:248,213;r24ov.s23:156,212;r24ov.s2:172,212;r24ov.s3:150,212;r24ov.u0:206,213;r24ov.u15:296,217;r24ov.u1:270,215;r24ov.u2:296,220;r24swL.r0:244,212;r24swL.r1:168,212;r24swL.r2:156,212;r24swL.s12:190,212;r24swL.s1:296,213;r24swL.s23:286,212;r24swL.s2:256,212;r24swL.s3:296,212;r24swL.u0:218,213;r24swL.u15:296,217;r24swL.u1:296,215;r24swL.u2:276,235;r24swR.r0:232,212;r24swR.r1:182,212;r24swR.r2:156,212;r24swR.s12:244,213;r24swR.s1:296,212;r24swR.s23:224,214;r24swR.s2:188,214;r24swR.s3:284,213;r24swR.u0:296,213;r24swR.u15:296,267;r24swR.u1:296,213;r24swR.u2:212,287;r24th.r0:150,212;r24th.r1:150,212;r24th.r2:150,212;r24th.s12:150,213;r24th.s1:150,212;r24th.s23:150,212;r24th.s2:150,213;r24th.s3:150,212;r24th.u0:182,212;r24th.u15:248,212;r24th.u1:224,212;r24th.u2:270,212;r24w0:150,212;r24w1:152,213;r24w2:152,215;r24w3:152,213;r24w4:150,212;r24w5:152,213;r24w6:152,215;r24w7:152,213",
      "s_skeleton": "r21d1:106,133;r21d2:106,133;r21d3:106,133;r21d4:106,133;r21g0:106,133;r21g10:126,133;r21g11:118,133;r21g1:106,133;r21g2:106,133;r21g3:106,133;r21g4:106,133;r21g5:106,133;r21g6:106,133;r21g7:114,133;r21g8:124,133;r21g9:128,133;r21gs:106,133;r21h0:162,133;r21h1:166,133;r21idle:112,133;r21r0:106,133;r21r1:106,133;r21r2:106,133;r21s12:166,133;r21s1:166,150;r21s23:106,133;r21s2:106,133;r21s3:106,133;r21u0:166,133;r21u15:116,157;r21u1:164,152;r21u2:118,157;r21w0:106,133;r21w10:106,133;r21w11:106,133;r21w1:134,133;r21w2:154,133;r21w3:160,134;r21w4:154,133;r21w5:134,133;r21w6:106,133;r21w7:106,133;r21w8:106,133;r21w9:106,134",
      "s_spider": "r24ca.r0:128,156;r24ca.r1:118,152;r24ca.r2:118,152;r24ca.s12:136,167;r24ca.s1:136,167;r24ca.s23:136,167;r24ca.s2:136,167;r24ca.s3:136,167;r24ca.u0:124,154;r24ca.u15:132,162;r24ca.u1:128,158;r24ca.u2:134,165;r24d1:132,155;r24d2:118,152;r24d3:118,152;r24d4:118,152;r24d5:118,152;r24g0:126,152;r24g10:122,152;r24g11:124,152;r24g1:124,153;r24g2:122,153;r24g3:120,152;r24g4:122,152;r24g5:124,152;r24g6:126,152;r24g7:124,153;r24g8:122,153;r24g9:120,152;r24gs:118,152;r24h0:126,153;r24h1:130,154;r24idle:120,152;r24swL.r0:118,152;r24swL.r1:118,152;r24swL.r2:118,152;r24swL.s12:118,152;r24swL.s1:132,152;r24swL.s23:118,152;r24swL.s2:118,152;r24swL.s3:118,152;r24swL.u0:128,152;r24swL.u15:136,152;r24swL.u1:134,152;r24swL.u2:138,152;r24swR.r0:118,152;r24swR.r1:118,152;r24swR.r2:118,152;r24swR.s12:118,152;r24swR.s1:132,152;r24swR.s23:118,152;r24swR.s2:118,152;r24swR.s3:118,152;r24swR.u0:128,152;r24swR.u15:136,152;r24swR.u1:134,152;r24swR.u2:138,152;r24th.r0:118,152;r24th.r1:118,152;r24th.r2:118,152;r24th.s12:118,152;r24th.s1:124,153;r24th.s23:118,152;r24th.s2:118,152;r24th.s3:118,152;r24th.u0:124,153;r24th.u15:134,159;r24th.u1:130,156;r24th.u2:138,161;r24w0:118,153;r24w1:122,152;r24w2:124,152;r24w3:122,152;r24w4:118,153;r24w5:118,152;r24w6:120,152;r24w7:118,152",
      "s_uknight": "r24d1:234,217;r24d2:210,216;r24d3:226,216;r24d4:250,216;r24d5:294,216;r24g0:138,216;r24g10:142,216;r24g11:140,216;r24g1:138,216;r24g2:140,217;r24g3:142,217;r24g4:142,216;r24g5:140,216;r24g6:138,216;r24g7:136,216;r24g8:140,216;r24g9:142,217;r24gs:136,216;r24h0:138,216;r24h1:140,216;r24idle:136,216;r24ov.r0:136,216;r24ov.r1:136,216;r24ov.r2:136,216;r24ov.s12:272,216;r24ov.s1:294,216;r24ov.s23:136,216;r24ov.s2:136,216;r24ov.s3:136,216;r24ov.u0:248,216;r24ov.u15:248,267;r24ov.u1:294,217;r24ov.u2:186,302;r24swL.r0:220,216;r24swL.r1:144,216;r24swL.r2:140,216;r24swL.s12:138,216;r24swL.s1:194,216;r24swL.s23:260,216;r24swL.s2:232,216;r24swL.s3:284,216;r24swL.u0:158,216;r24swL.u15:210,219;r24swL.u1:200,217;r24swL.u2:204,220;r24swR.r0:202,216;r24swR.r1:146,216;r24swR.r2:140,216;r24swR.s12:138,216;r24swR.s1:294,216;r24swR.s23:210,216;r24swR.s2:184,217;r24swR.s3:224,216;r24swR.u0:218,216;r24swR.u15:294,216;r24swR.u1:294,216;r24swR.u2:294,234;r24th.r0:136,216;r24th.r1:136,216;r24th.r2:136,216;r24th.s12:144,216;r24th.s1:154,216;r24th.s23:136,216;r24th.s2:136,216;r24th.s3:136,216;r24th.u0:138,216;r24th.u15:150,220;r24th.u1:154,217;r24th.u2:170,223;r24w0:136,216;r24w1:138,216;r24w2:138,217;r24w3:138,216;r24w4:136,216;r24w5:138,216;r24w6:138,217;r24w7:138,216",
      "s_vknight": "r24ca.r0:246,203;r24ca.r1:146,203;r24ca.r2:144,203;r24ca.s12:144,277;r24ca.s1:144,277;r24ca.s23:144,277;r24ca.s2:144,277;r24ca.s3:144,277;r24ca.u0:248,203;r24ca.u15:144,266;r24ca.u1:144,260;r24ca.u2:144,272;r24d1:152,205;r24d2:150,203;r24d3:230,203;r24d4:256,203;r24d5:270,203;r24g0:144,203;r24g10:148,203;r24g11:146,203;r24g1:144,203;r24g2:146,203;r24g3:146,203;r24g4:148,203;r24g5:146,203;r24g6:144,203;r24g7:144,203;r24g8:146,203;r24g9:146,203;r24gs:144,203;r24h0:144,203;r24h1:148,203;r24idle:144,203;r24ov.r0:144,203;r24ov.r1:144,203;r24ov.r2:144,203;r24ov.s12:144,203;r24ov.s1:144,203;r24ov.s23:144,203;r24ov.s2:144,203;r24ov.s3:144,203;r24ov.u0:144,203;r24ov.u15:144,205;r24ov.u1:144,203;r24ov.u2:152,207;r24swL.r0:266,203;r24swL.r1:180,203;r24swL.r2:148,203;r24swL.s12:144,203;r24swL.s1:220,203;r24swL.s23:270,203;r24swL.s2:232,203;r24swL.s3:270,203;r24swL.u0:160,203;r24swL.u15:270,203;r24swL.u1:270,203;r24swL.u2:250,227;r24swR.r0:262,203;r24swR.r1:170,203;r24swR.r2:148,203;r24swR.s12:144,203;r24swR.s1:226,203;r24swR.s23:270,203;r24swR.s2:226,203;r24swR.s3:270,203;r24swR.u0:170,203;r24swR.u15:270,204;r24swR.u1:270,203;r24swR.u2:238,233;r24w0:144,203;r24w1:144,203;r24w2:144,203;r24w3:144,203;r24w4:144,203;r24w5:144,203;r24w6:144,203;r24w7:144,203",
      "s_werewolf": "r21d1:104,136;r21d2:104,136;r21d3:104,136;r21d4:112,136;r21g0:104,136;r21g10:108,136;r21g11:106,136;r21g1:104,136;r21g2:104,136;r21g3:106,136;r21g4:106,136;r21g5:106,136;r21g6:106,136;r21g7:106,136;r21g8:108,136;r21g9:108,136;r21gs:104,136;r21h0:116,136;r21h1:136,136;r21idle:108,136;r21r0:104,136;r21r1:104,136;r21r2:104,136;r21s12:124,136;r21s1:159,140;r21s23:104,136;r21s2:104,136;r21s3:104,136;r21u0:126,136;r21u15:159,136;r21u1:154,136;r21u2:159,136;r21w0:104,136;r21w10:112,136;r21w11:110,136;r21w1:106,136;r21w2:108,136;r21w3:108,136;r21w4:108,136;r21w5:106,136;r21w6:104,136;r21w7:110,136;r21w8:112,136;r21w9:114,136",
      "s_witch": "r24ca.r0:130,198;r24ca.r1:138,198;r24ca.r2:130,198;r24ca.s12:130,206;r24ca.s1:130,206;r24ca.s23:130,206;r24ca.s2:130,206;r24ca.s3:130,206;r24ca.u0:130,198;r24ca.u15:130,202;r24ca.u1:130,199;r24ca.u2:130,204;r24d1:134,200;r24d2:182,198;r24d3:192,198;r24d4:212,198;r24d5:180,198;r24g0:130,198;r24g10:132,199;r24g11:130,198;r24g1:130,198;r24g2:132,198;r24g3:132,199;r24g4:132,198;r24g5:130,198;r24g6:130,198;r24g7:130,198;r24g8:132,199;r24g9:132,200;r24gs:130,198;r24h0:134,198;r24h1:152,198;r24idle:130,198;r24ov.r0:130,198;r24ov.r1:130,198;r24ov.r2:130,198;r24ov.s12:130,199;r24ov.s1:130,207;r24ov.s23:130,198;r24ov.s2:130,198;r24ov.s3:130,198;r24ov.u0:130,204;r24ov.u15:130,222;r24ov.u1:130,213;r24ov.u2:130,231;r24swL.r0:136,198;r24swL.r1:136,198;r24swL.r2:132,198;r24swL.s12:132,198;r24swL.s1:132,198;r24swL.s23:136,200;r24swL.s2:136,199;r24swL.s3:138,200;r24swL.u0:132,198;r24swL.u15:138,198;r24swL.u1:134,198;r24swL.u2:142,198;r24swR.r0:150,198;r24swR.r1:144,198;r24swR.r2:134,198;r24swR.s12:134,198;r24swR.s1:132,198;r24swR.s23:150,198;r24swR.s2:144,198;r24swR.s3:154,198;r24swR.u0:132,198;r24swR.u15:136,200;r24swR.u1:134,198;r24swR.u2:136,201;r24w0:130,200;r24w1:130,198;r24w2:132,198;r24w3:130,198;r24w4:130,199;r24w5:130,199;r24w6:132,198;r24w7:130,199",
      "s_zombie": "r21d1:72,131;r21d2:72,131;r21d3:78,131;r21d4:88,131;r21g0:72,131;r21g10:72,131;r21g11:72,131;r21g1:72,131;r21g2:72,131;r21g3:74,131;r21g4:74,131;r21g5:72,131;r21g6:72,131;r21g7:76,131;r21g8:78,131;r21g9:74,131;r21gs:72,131;r21h0:86,131;r21h1:100,131;r21idle:74,131;r21r0:72,131;r21r1:72,131;r21r2:72,131;r21s12:112,131;r21s1:122,131;r21s23:74,131;r21s2:90,131;r21s3:72,131;r21u0:102,131;r21u15:116,132;r21u1:118,131;r21u2:90,141;r21w0:72,131;r21w10:78,131;r21w11:74,131;r21w1:74,131;r21w2:76,131;r21w3:78,132;r21w4:76,131;r21w5:74,131;r21w6:72,131;r21w7:74,131;r21w8:78,131;r21w9:80,131",
    };
    for (const spr in packed) for (const item of packed[spr].split(';')) {
      const c = item.indexOf(':'), z = item.indexOf(',', c);
      DIMS[spr + '@' + item.slice(0, c)] = [+item.slice(c + 1, z), +item.slice(z + 1)];
    }
  }
  M.dims = DIMS;
  M.dimOf = name => DIMS[name] || null;
  const INFO = Object.create(null), PARSED = Object.create(null), ARMED = Object.create(null);
  const fail = (where, e) => { if (M.err.length < 20) M.err.push(where + ': ' + String(e && e.message || e)); };
  const ss = (a, b, x) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const ANIM = /^(?:r21|r24|s51_|f6|m7|m8|a20s|i\d+$|w\d+$|a[012][LR]$|h[LR]$|d[1-5]$|cast$)/;

  function archOf(type, d) {
    const t = String(type || '').toLowerCase();
    if (/ghost|voidshade|wisp|wraith|spirit|phantom|shade/.test(t) || (d && d.mat === 'ecto')) return 'float';
    if ((d && d.fly) || /bat|imp|gargoyle|crow|murder|matriarch/.test(t)) return 'fly';
    if (/spider|brood/.test(t)) return 'spider';
    if (/hellhound|cerberax|alphawolf|werewolf|hound|leaper|stalker/.test(t)) return 'beast';
    if (/colossus|minotaur|assembler|forgefather|bastion|ferrum|cistern|roofer/.test(t)) return 'heavy';
    if (/zombie|ghoul|thrall|drowned|gravedigger|slag|leech/.test(t)) return 'shamble';
    if (/witch|lich|acolyte|cantor|abbess|herald|horologist|soulwright|osssaint|boghag|vigil|penance|knell|wclone|phyl/.test(t)) return 'caster';
    return 'biped';
  }

  function register() {
    for (const type of Object.keys(EDEF)) {
      const d = EDEF[type];
      if (!d || !d.spr) continue;
      const old = INFO[d.spr];
      if (old && !(d.boss && !old.d.boss)) continue;
      INFO[d.spr] = { type, d, spr: d.spr, arch: archOf(type, d), A: null };
    }
  }
  register();

  function parse(name) {
    if (typeof name !== 'string') return null;
    if (name in PARSED) return PARSED[name];
    const at = name.indexOf('@');
    if (at < 1) return null; // base sprites are never cached as derived frames
    const spr = name.slice(0, at);
    if (!INFO[spr]) return null;
    const parts = name.slice(at + 1).split('@');
    const first = parts[0];
    if (!ANIM.test(first) || parts.slice(1).some(p => p !== 's51' && p !== 's56')) {
      PARSED[name] = null;
      return null;
    }
    let family = 'legacy', key = first;
    const m = /^(r21|r24|s51_|f6|m7|m8|a20s)(.*)$/.exec(first);
    if (m) { family = m[1]; key = m[2]; }
    const p = { name, spr, info: INFO[spr], family, key, primary: spr + '@' + first, parts };
    PARSED[name] = p;
    return p;
  }

  function anatomy(info) {
    const t = T[info.spr];
    if (!t || !t.d || t.w < 2 || t.h < 2) return null;
    if (info.A && info.A.t === t && info.A.data === t.d) return info.A;
    const W = t.w, H = t.h, d = t.d;
    let top = H, bot = -1, l = W, r = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if ((d[y * W + x] >>> 24) >= 4) {
        if (y < top) top = y;
        if (y > bot) bot = y;
        if (x < l) l = x;
        if (x > r) r = x;
      }
    }
    if (bot < top) return null;
    const edge = [];
    for (let y = top; y <= bot; y++) for (let x = l; x <= r; x++) {
      const i = y * W + x;
      if ((d[i] >>> 24) < 4) continue;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1 ||
          (d[i - 1] >>> 24) < 4 || (d[i + 1] >>> 24) < 4 ||
          (d[i - W] >>> 24) < 4 || (d[i + W] >>> 24) < 4) edge.push(x, y);
    }
    // Use the sprite's horizontal centre so the torso, cape and a centred weapon move together.
    const A = { t, data: d, W, H, top, bot, l, r, bh: Math.max(1, bot - top), bw: Math.max(1, r - l),
      cx: (l + r) * 0.5, edge };
    info.A = A;
    return A;
  }

  function rigFor(p) {
    const spr = p.spr;
    if (p.family === 'r24' && window.FNDR24 && FNDR24.api) {
      const R = FNDR24.api.RIG;
      for (const k in R) if (R[k].spr === spr) return R[k];
    }
    if (p.family === 'r21' && window.FNDR21 && FNDR21.api) {
      const R = FNDR21.api.RIG;
      for (const k in R) if (R[k].spr === spr) return R[k];
    }
    return null;
  }

  function offsets(p, tex, A) {
    const W = A.W, H = A.H;
    let pb = 0;
    if (p.family === 'r21' || p.family === 'r24') {
      const R = rigFor(p);
      if (R && R.pad) pb = R.pad.b || 0;
      else if (p.family === 'r21') {
        for (const type in EDEF) {
          const d = EDEF[type];
          if (d && d.spr === p.spr && !d.boss && d.fly) { pb = Math.round(H * 0.1); break; }
        }
      }
    } else if (p.family === 's51_') {
      const E = window.FNDS51 && FNDS51.elastic && FNDS51.elastic[p.spr];
      const f = E && E[p.key];
      if (f && typeof f.dz === 'number') pb = Math.round(f.dz * H);
      else if (p.info.arch === 'fly' || p.info.arch === 'float') pb = Math.max(4, Math.round(H * 0.08));
    }
    let ox = (tex.w - W) / 2;
    if (p.family === 'r21' || p.family === 'r24') {
      // The rig baker crops symmetrically around the centre, flooring the left crop boundary.
      const R = rigFor(p);
      let px = R && R.pad ? R.pad.x : Math.round(W * 0.28);
      if (!R && p.family === 'r21') px = Math.round(W * 0.28);
      const cx = px + W / 2;
      // Recover the crop from the output width. Normally nw = 2 * half.
      let half = Math.ceil(tex.w / 2);
      if (tex.w % 2 === 0) {
        const nx = Math.max(0, Math.floor(cx - half));
        ox = px - nx;
      } else {
        // A crop clipped at the right edge of the padded canvas.
        let found = false;
        for (let h = Math.floor(tex.w / 2); h <= Math.ceil(W + px); h++) {
          const nx = Math.max(0, Math.floor(cx - h));
          const nw = Math.min(W + 2 * px, nx + 2 * h) - nx;
          if (nw === tex.w) { ox = px - nx; found = true; break; }
        }
        if (!found) ox = Math.round(ox);
      }
    }
    return { ox, oy: tex.h - H - pb, pb };
  }

  function pose(p) {
    let k = p.key, fam = '', side = 1;
    const dot = k.indexOf('.');
    if (dot >= 0) { fam = k.slice(0, dot); k = k.slice(dot + 1); }
    if (/L$/.test(fam)) side = -1;
    if (/L$/.test(k)) { side = -1; k = k.slice(0, -1); }
    else if (/R$/.test(k)) { side = 1; k = k.slice(0, -1); }
    if (fam.endsWith('L') || fam.endsWith('R')) fam = fam.slice(0, -1);

    // Forward displacement parameters. Positive stretch raises the upper body.
    const P = { lean: 0, stretch: 0, spread: 0, stride: 0, lift: 0, wing: 0, swing: 0, wave: 0, phase: 0, bob: 0 };
    const arch = p.info.arch;
    let m;
    if ((m = /^w(\d+)(h)?$/.exec(k)) || (m = /^g(\d+)$/.exec(k))) {
      const i = +m[1];
      let ph;
      if (k[0] === 'g') ph = i / 12 * TAU;
      else if (p.family === 's51_') ph = i / 6 * TAU;
      else if (p.family === 'r24') ph = i / 8 * TAU;
      else if (p.family === 'r21') ph = i / 6 * TAU;
      else {
        // Legacy two-step walk: w1 and w2 are opposite steps; f6 w1h/w2h are half steps.
        ph = i === 1 ? Math.PI / 2 : i === 2 ? -Math.PI / 2 : 0;
      }
      let s = Math.sin(ph), c = Math.cos(ph);
      if (/h$/.test(k)) { s *= 0.5; c *= 0.5; }
      const heavy = arch === 'heavy' ? 0.8 : arch === 'shamble' ? 1.15 : 1;
      P.lean = 0.030 * s * heavy;
      P.stride = -0.040 * s * heavy;
      P.lift = 0.026 * s;
      P.bob = 0.012 * (0.5 - 0.5 * Math.cos(2 * ph));
      P.stretch = -0.010 * (0.5 + 0.5 * Math.cos(2 * ph));
      P.swing = -0.035 * s;
      P.wing = (arch === 'fly' ? 0.105 : arch === 'spider' ? 0.040 : 0.012) * (arch === 'fly' ? c : s);
      P.wave = arch === 'float' ? 0.055 : arch === 'spider' ? 0.018 : 0.008;
      P.phase = ph;
      return P;
    }
    if (k === 'w') {
      P.lean = 0.025 * side; P.stride = -0.035 * side; P.lift = 0.022 * side;
      P.swing = -0.025 * side; P.bob = 0.008;
      return P;
    }
    if (k === 'gs') { P.stretch = -0.008; P.spread = 0.006; return P; }
    if (k === 'idle' || /^i\d+$/.test(k)) {
      const b = k === 'i0' ? -1 : 1;
      P.stretch = 0.016 * b;
      P.spread = -0.008 * b;
      P.lean = 0.006 * b;
      P.wing = arch === 'fly' ? -0.025 * b : 0;
      P.wave = arch === 'float' ? 0.018 : 0;
      return P;
    }

    // Normalize legacy, in-between and attack-family names to one pose vocabulary.
    let kind = k, a = 1;
    if (p.family === 'a20s') { kind = 's2'; }
    else if (k === 'a0') { kind = 'u0'; }
    else if (k === 'a1') { kind = 'u2'; }
    else if (k === 'a1h') { kind = 'u1'; }
    else if (k === 'a2') { kind = 's2'; }
    else if (k === 'a2h') { kind = 's1'; }
    else if (k === 'h') { kind = 'h1'; }
    else if (k === 'hh') { kind = 'h0'; }
    else if (k === 'rc') { kind = 'r1'; a = 0.6; }
    else if (k === 'cast') { kind = 'u2'; fam = 'ca'; }
    else if ((m = /^(th|sw|pl|ca)(W|S)$/.exec(k))) {
      fam = m[1]; kind = m[2] === 'W' ? 'u2' : 's2';
    }

    const amp = { u0: 0.4, u1: 0.65, u15: 0.82, u2: 1, s1: 0.78, s12: 0.9, s2: 1, s23: 0.92, s3: 0.82,
      r0: 0.65, r1: 0.5, r2: 0.25, h0: 0.5, h1: 1 };
    if (amp[kind] !== undefined) a *= amp[kind];

    if (kind[0] === 'u') {
      P.lean = -0.085 * side * a;
      P.stretch = (fam === 'ov' || fam === 'ca' ? 0.045 : fam === 'th' || fam === 'pl' ? -0.055 : 0.018) * a;
      P.spread = -0.018 * a;
      P.swing = -0.045 * side * a;
      P.wing = -(arch === 'fly' ? 0.12 : 0.045) * a;
      P.stride = 0.012 * side * a;
      if (fam === 'ca') { P.lean *= 0.35; P.spread = 0.025 * a; }
    } else if (kind[0] === 's') {
      P.lean = 0.105 * side * a;
      P.stretch = (fam === 'ov' || fam === 'pl' ? -0.085 : fam === 'ca' ? -0.025 : -0.040) * a;
      P.spread = 0.030 * a;
      P.swing = 0.065 * side * a;
      P.wing = (arch === 'fly' ? 0.12 : 0.040) * a;
      P.stride = -0.018 * side * a;
      if (kind === 's3') { P.lean *= 0.9; P.swing *= 1.15; }
      if (fam === 'ca') { P.lean *= 0.55; P.spread = 0.045 * a; }
    } else if (kind[0] === 'r') {
      P.lean = 0.065 * side * a;
      P.stretch = -0.045 * a;
      P.spread = 0.012 * a;
      P.swing = 0.030 * side * a;
      P.wing = 0.025 * a;
    } else if (kind[0] === 'h') {
      P.lean = -0.090 * side * a;
      P.stretch = -0.045 * a;
      P.spread = 0.025 * a;
      P.swing = -0.035 * side * a;
      P.wing = -0.030 * a;
    } else if ((m = /^d([1-5])$/.exec(k))) {
      const n = +m[1];
      if (n === 1) {
        P.lean = -0.055; P.stretch = -0.06; P.spread = 0.015; P.wing = -0.025;
      } else {
        const z = p.family === 'r24' ? [0, 0, 0.25, 0.5, 0.78, 0.7][n] :
          p.family === 'r21' ? [0, 0, 0.38, 0.65, 0.9][n] || 0.9 :
          [0, 0, 0.45, 0.85][n] || 0.85;
        P.lean = 0.20 * z;
        P.stretch = -0.43 * z;
        P.spread = 0.12 * z;
        P.swing = 0.025 * z;
        P.wing = 0.07 * z;
      }
    }
    return P;
  }

  // Forward displacement of the whole sprite. Every term is smooth across the entire image.
  const D = new Float64Array(2);
  function disp(A, P, x, y, arch, mound) {
    const v = (A.bot - y) / A.bh;
    const q0 = (x - A.cx) / (A.bw * 0.5);
    const q = q0 / Math.sqrt(1 + q0 * q0) * 1.41421356237;
    const body = ss(0, 1, v);
    const bend = body * (0.65 + 0.35 * body);
    const low = 1 - ss(0.05, 0.68, v);
    const outer = ss(0.05, 0.65, v) * (1 - 0.35 * ss(0.8, 1.1, v));
    const arms = Math.sin(Math.PI * ss(0.08, 1.02, v));
    let dx = P.lean * A.bw * bend;
    dx += P.spread * (x - A.cx) * (0.25 + 0.75 * body);
    dx += P.stride * A.bw * low;
    dx += P.swing * A.bw * 0.35 * arms;
    let dy = -P.stretch * (A.bot - y);
    dy -= P.bob * A.bh * body;
    dy += P.swing * A.bh * q * arms * 0.65;
    dy += P.wing * A.bh * Math.min(q * q, 4) * 0.5 * outer;

    // Broad alternating stride: the transition spans the whole body, never a narrow centre seam.
    const side = Math.sin(Math.max(-1.5, Math.min(1.5, q0 * 1.25)) * 1.0471975512);
    dy -= P.lift * A.bh * side * low * ss(-0.02, 0.16, v);
    dx += P.stride * A.bw * 0.35 * side * low * ss(0, 0.2, v);

    if (P.wave) {
      if (arch === 'float') dx += P.wave * A.bw * Math.sin(P.phase + v * 3.2) * (1 - body * 0.65);
      else if (arch === 'spider') dy += P.wave * A.bh * Math.sin(P.phase + q0 * 2.4 + v * 2.0) * Math.min(1, q0 * q0) * outer;
      else dx += P.wave * A.bw * Math.sin(P.phase + v * 3.0) * body;
    }
    if (mound) {
      const keep = ss(0.08, 0.32, v);
      dx *= keep; dy *= keep;
    }
    D[0] = dx; D[1] = dy;
  }

  const SCALED = {};
  function scaled(P, k) {
    for (const n in P) SCALED[n] = n === 'phase' ? P[n] : P[n] * k;
    return SCALED;
  }

  function fits(A, P, k, tex, ox, oy, arch, mound) {
    const S = scaled(P, k), e = A.edge;
    for (let i = 0; i < e.length; i += 2) {
      const x = e[i], y = e[i + 1];
      disp(A, S, x, y, arch, mound);
      const X = Math.round(x + D[0] + ox), Y = Math.round(y + D[1] + oy);
      if (X < 0 || Y < 0 || X >= tex.w || Y >= tex.h) {
        // Preserve any original edge placement; only reject newly introduced clipping.
        const X0 = x + ox, Y0 = y + oy;
        if ((X < 0 && X < X0) || (Y < 0 && Y < Y0) ||
            (X >= tex.w && X > X0) || (Y >= tex.h && Y > Y0)) return false;
      }
    }
    return true;
  }

  function legacyDeath(p, tex, A, out) {
    if (p.family !== 'legacy' || p.key !== 'd3') return false;
    const spr = p.spr, px = Math.round(A.W * 0.14);
    if (spr === 's_spider' || spr === 's_hellhound' || spr === 's_ghost') return false;
    const fly = spr === 's_bat' || spr === 's_imp';
    for (let Y = 0; Y < tex.h; Y++) for (let X = 0; X < tex.w; X++) {
      let x, y;
      if (fly) { x = X - px; y = A.top + (tex.h - 1 - Y) / 0.62; }
      else { x = A.l - 1 + Y / 0.72; y = A.bot - (X - px); }
      x = Math.round(x); y = Math.round(y);
      if (x >= 0 && y >= 0 && x < A.W && y < A.H) out[Y * tex.w + X] = A.data[y * A.W + x];
    }
    return true;
  }

  // Suppress the older repair passes for this one enemy frame. They otherwise fill natural openings
  // between legs, wings and weapons after the continuous frame has been generated.
  const dummy = { w: 1, h: 1, d: new Uint32Array(1) };
  function put(name, value) {
    Object.defineProperty(T, name, { value, writable: true, enumerable: true, configurable: true });
  }
  function suppressRepairs(name) {
    const desc = Object.getOwnPropertyDescriptor(T, name);
    try {
      put(name, dummy);
      if (window.FNDS65 && typeof FNDS65._sealNow === 'function') FNDS65._sealNow(name);
      if (window.FNDS70 && typeof FNDS70._sealNow === 'function') FNDS70._sealNow(name);
    } finally {
      if (desc) Object.defineProperty(T, name, desc);
      else delete T[name];
    }
  }


  // ===== fndS76a: articulated, pre-baked attack frames =====
  // Each limb and its weapon move together. The body behind the limb is filled from nearby
  // body pixels, and overlapping shoulder caps keep every limb attached.
  const SWING = Object.create(null);
  const ATTACK_KEYS = /^(u0|u1|u15|u2|s1|s12|s2|s23|s3|r0|r1|r2|cast)$/;

  function attackInfo(p) {
    if (p.attack !== undefined) return p.attack;
    let k = p.key, fam = '', side = 1;
    const dot = k.indexOf('.');
    if (dot >= 0) { fam = k.slice(0, dot); k = k.slice(dot + 1); }
    if (/L$/.test(fam)) side = -1;
    if (/L$/.test(k)) { side = -1; k = k.slice(0, -1); }
    else if (/R$/.test(k)) { side = 1; k = k.slice(0, -1); }
    fam = fam.replace(/[LR]$/, '');
    if (p.family === 'a20s') k = 's2';
    else if (k === 'a0') k = 'u0';
    else if (k === 'a1') k = 'u2';
    else if (k === 'a1h') k = 'u1';
    else if (k === 'a2') k = 's2';
    else if (k === 'a2h') k = 's1';
    else if (k === 'rc') k = 'r1';
    else if (k === 'cast') { k = 'u2'; fam = 'ca'; }
    else {
      const m = /^(th|sw|pl|ca)(W|S)$/.exec(k);
      if (m) { fam = m[1]; k = m[2] === 'W' ? 'u2' : 's2'; }
    }
    p.attack = ATTACK_KEYS.test(k) ? { k, fam, side } : null;
    return p.attack;
  }

  // Alpha Wolf: separate only the arms and claws, preserving the original torso and legs.
  const WOLF_POLYS = {
    armL: [[0, 43], [29, 41], [40, 42], [47, 48], [49, 60], [48, 75], [46, 89], [44, 105], [42, 113], [39, 120], [35, 128], [39, 132], [42, 137], [42, 148], [39, 154], [36, 153], [35, 145], [34, 141], [29, 138], [26, 141], [26, 156], [33, 163], [33, 166], [29, 167], [29, 175], [20, 175], [20, 185], [0, 185]],
    armR: [[160, 39], [132, 39], [120, 41], [114, 49], [112, 64], [113, 79], [116, 90], [123, 100], [124, 113], [126, 128], [121, 134], [116, 139], [114, 145], [114, 157], [117, 163], [120, 163], [123, 157], [124, 147], [128, 145], [131, 145], [131, 155], [129, 163], [121, 173], [121, 177], [128, 177], [133, 171], [133, 178], [137, 184], [137, 188], [160, 188]]
  };
  function wolfInside(poly, x, y) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
  }
  function wolfArm(x, y) {
    if (wolfInside(WOLF_POLYS.armL, x + 0.01, y + 0.01)) return 'armL';
    if (wolfInside(WOLF_POLYS.armR, x + 0.01, y + 0.01)) return 'armR';
    return null;
  }

  function wolfBody(S, A, mask) {
    const W = A.W, H = A.H, d = A.data, labels = S.labels;
    const body = new Uint32Array(W * H);
    const moved = i => labels[i] && (mask & (1 << (labels[i] - 1)));
    for (let i = 0; i < body.length; i++) if (!moved(i)) body[i] = d[i];
    const leftId = S.limbs.find(L => L.name === 'armL').id;
    const leftLeg = [[131, 38], [140, 40], [148, 39], [153, 38], [157, 41]];
    const rightLeg = [[131, 124], [140, 124], [148, 126], [156, 126], [164, 124], [170, 124], [176, 128]];
    const interp = (pts, y) => {
      if (y <= pts[0][0]) return pts[0][1];
      for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) {
        const a = pts[i - 1], b = pts[i];
        return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]);
      }
      return pts[pts.length - 1][1];
    };
    const fur = (x, y, light) => {
      const n = ((x * 7 + y * 13 + ((x * y) % 5) * 3) % 11);
      const v = Math.max(0, light);
      return ((255 << 24) | (Math.round(38 + v * 65 + n * 2) << 16) |
        (Math.round(12 + v * 18 + n) << 8) | Math.round(25 + v * 48 + n * 1.5)) >>> 0;
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!moved(i)) continue;
      const left = labels[i] === leftId;
      const cx = left ? 48 : 115, cy = 61;
      const ex = (x - cx) / 17, ey = (y - cy) / 27;
      const shoulder = ex * ex + ey * ey;
      if (shoulder <= 1 && y >= 39 && y <= 90) {
        body[i] = shoulder > 0.84 ? fur(x, y, 0) : fur(x, y, 0.25 + 0.5 * (1 - shoulder));
        continue;
      }
      let leg = false, edge = false;
      if (left && y >= 131 && y <= 157) {
        const e = interp(leftLeg, y);
        leg = x >= e; edge = x < e + 1.5;
      } else if (!left && y >= 131 && y <= 176) {
        const e = interp(rightLeg, y);
        leg = x <= e; edge = x > e - 1.5;
      }
      if (leg) body[i] = edge ? fur(x, y, 0.85) : fur(x, y, 0.22);
    }
    // Transfer isolated claw edges left beside the legs to the corresponding arm.
    const seen = new Uint8Array(W * H), comps = [];
    for (let i = 0; i < body.length; i++) {
      if (seen[i] || !(body[i] >>> 24)) continue;
      const q = [i]; seen[i] = 1;
      for (let h = 0; h < q.length; h++) {
        const j = q[h], x = j % W, y = (j / W) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const k = ny * W + nx;
          if (!seen[k] && (body[k] >>> 24)) { seen[k] = 1; q.push(k); }
        }
      }
      comps.push(q);
    }
    comps.sort((a, b) => b.length - a.length);
    for (let c = 1; c < comps.length; c++) for (const i of comps[c]) {
      const x = i % W, y = (i / W) | 0;
      const L = S.limbs.find(l => l.name === (x < 80 ? 'armL' : 'armR'));
      if (L && (mask & (1 << (L.id - 1))) && y >= 125) {
        L.layer[i] = body[i]; labels[i] = L.id;
        L.l = Math.min(L.l, x); L.r = Math.max(L.r, x);
        L.t = Math.min(L.t, y); L.b = Math.max(L.b, y);
      }
      body[i] = 0;
    }
    return body;
  }

  function swingRig(p, A) {
    const spr = p.spr, old = SWING[spr];
    if (old && old.data === A.data) return old;
    let R = null;
    if (window.FNDR24 && FNDR24.api) {
      for (const k in FNDR24.api.RIG) if (FNDR24.api.RIG[k].spr === spr) { R = FNDR24.api.RIG[k]; break; }
    }
    if (!R && window.FNDR21 && FNDR21.api) {
      for (const k in FNDR21.api.RIG) if (FNDR21.api.RIG[k].spr === spr) { R = FNDR21.api.RIG[k]; break; }
    }
    if (!R && window.FNDR21 && FNDR21.api && p.info.arch !== 'spider') {
      try { R = FNDR21.api.autoRig(p.info.type, A.t); } catch (e) { R = null; }
    }
    const S = { data: A.data, limbs: [], labels: null, bodies: Object.create(null), center: A.cx };
    SWING[spr] = S;
    if (!R || !R.parts || !R.claim) return S;

    const parts = R.parts;
    if (parts.torso && parts.torso.piv) S.center = parts.torso.piv[0];
    // Some robes use an off-centre torso pivot; keep the visual centre when the difference is large.
    if (Math.abs(S.center - A.cx) > A.bw * 0.2) S.center = A.cx;

    const isLimb = n => /^(arm|ua|fa|wing|shd|shield|sword|axe|staff|banner|weapon|claw|hammer|mace)/i.test(n) ||
      (p.info.arch === 'spider' && /^leg[LR]1$/.test(n));
    const rootOf = n => {
      let root = null, cur = n, guard = 0;
      while (cur && parts[cur] && guard++ < 12) {
        if (isLimb(cur)) root = cur;
        cur = parts[cur].par;
      }
      return root;
    };

    const groups = Object.create(null);
    const partGroup = Object.create(null);
    for (const n of Object.keys(parts)) {
      const root = rootOf(n);
      if (!root) continue;
      let g = root;
      // Valcor swings his greatsword with the right arm; the other arm braces.
      if (spr === 's_vknight' && (root === 'sword' || root === 'armR')) g = 'armR';
      partGroup[n] = g;
      if (!groups[g]) groups[g] = { name: g, parts: [], pivot: parts[g].piv.slice(), weapon: false, shield: false, wing: false };
      groups[g].parts.push(n);
      if (/sword|axe|staff|banner|weapon|claw|hammer|mace/i.test(n)) groups[g].weapon = true;
      if (/shd|shield/i.test(n)) groups[g].shield = true;
      if (/wing/i.test(n)) groups[g].wing = true;
    }

    const W = A.W, H = A.H, d = A.data;
    const labels = S.labels = new Uint8Array(W * H);
    const limbs = S.limbs = Object.values(groups);
    const index = Object.create(null);
    limbs.forEach((L, i) => {
      index[L.name] = i + 1;
      Object.assign(L, { id: i + 1, count: 0, sx: 0, sy: 0, l: W, r: -1, t: H, b: -1, layer: new Uint32Array(W * H) });
    });
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if ((d[i] >>> 24) === 0) continue;
      if (spr === 's_alphawolf' && W === 160 && H === 206 && groups.armL && groups.armR) {
        const g = wolfArm(x, y);
        if (g) {
          const L = limbs[index[g] - 1];
          labels[i] = L.id; L.layer[i] = d[i];
          L.count++; L.sx += x; L.sy += y;
          if (x < L.l) L.l = x; if (x > L.r) L.r = x;
          if (y < L.t) L.t = y; if (y > L.b) L.b = y;
        }
        continue;
      }
      for (let c = 0; c < R.claim.length; c++) {
        const n = R.claim[c], part = parts[n];
        if (!part || !part.has(x, y, 0)) continue;
        let g = partGroup[n];
        if (spr === 's_minotaur' && g && y >= 112) {
          const legLeft = y < 160 ? 60 - (y - 112) * 0.08 :
            y < 200 ? 56 - (y - 160) * 0.22 : 47;
          if (x >= legLeft && x <= 69) g = null;
        }
        if (g) {
          const L = limbs[index[g] - 1];
          labels[i] = L.id;
          L.layer[i] = d[i];
          L.count++; L.sx += x; L.sy += y;
          if (x < L.l) L.l = x; if (x > L.r) L.r = x;
          if (y < L.t) L.t = y; if (y > L.b) L.b = y;
        }
        break;
      }
    }

    for (const L of limbs) {
      if (!L.count) { L.empty = true; continue; }
      L.cx = L.sx / L.count; L.cy = L.sy / L.count;
      L.side = L.cx < S.center ? -1 : 1;
      if (spr === 's_vknight' && L.name === 'armR') {
        L.side = 1;
        L.pivot = [96, 52];
      }
      if (spr === 's_alphawolf' && W === 160 && H === 206) {
        if (L.name === 'armL') L.pivot = [43, 59];
        if (L.name === 'armR') L.pivot = [121, 59];
      }
      // Anchor the pivot to an actual pixel of the limb near the rig's shoulder.
      if (!L.central && !(spr === 's_vknight' && L.name === 'armR')) {
        let best = 1e9, bx = L.pivot[0], by = L.pivot[1];
        for (let y = L.t; y <= L.b; y++) for (let x = L.l; x <= L.r; x++) {
          if (labels[y * W + x] !== L.id) continue;
          const dd = (x - L.pivot[0]) ** 2 + (y - L.pivot[1]) ** 2;
          if (dd < best) { best = dd; bx = x; by = y; }
        }
        if (best > Math.max(16, (A.bh * 0.06) ** 2)) {
          // Keep the original pivot when it is close; otherwise move it onto the limb.
          L.pivot = [bx, by];
        }
      }
      L.initial = Math.atan2((L.cx - L.pivot[0]) * L.side, L.cy - L.pivot[1]);
      let far = 0;
      for (let y = L.t; y <= L.b; y++) for (let x = L.l; x <= L.r; x++) {
        if (labels[y * W + x] === L.id) far = Math.max(far, Math.hypot(x - L.pivot[0], y - L.pivot[1]));
      }
      L.radius = far;
    }
    return S;
  }

  function swingBody(S, A, mask) {
    if (S.bodies[mask]) return S.bodies[mask];
    if (A.t === T.s_alphawolf && A.W === 160 && A.H === 206) {
      return S.bodies[mask] = wolfBody(S, A, mask);
    }
    const W = A.W, H = A.H, d = A.data, labels = S.labels;
    const body = new Uint32Array(W * H);
    const moved = i => labels[i] && (mask & (1 << (labels[i] - 1)));
    for (let i = 0; i < body.length; i++) if (!moved(i)) body[i] = d[i];

    const torsoL = S.center - A.bw * 0.23, torsoR = S.center + A.bw * 0.23;
    const torsoT = A.top + A.bh * 0.16, torsoB = A.top + A.bh * 0.66;
    const maxFill = Math.max(8, Math.round(A.bw * 0.38));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!moved(i)) continue;
      let left = -1, right = -1, up = -1, down = -1;
      for (let k = 1; k <= maxFill && x - k >= 0; k++) {
        const j = i - k;
        if (moved(j)) continue;
        if ((body[j] >>> 24) > 40 && !labels[j]) left = j;
        break;
      }
      for (let k = 1; k <= maxFill && x + k < W; k++) {
        const j = i + k;
        if (moved(j)) continue;
        if ((body[j] >>> 24) > 40 && !labels[j]) right = j;
        break;
      }
      for (let k = 1; k <= maxFill && y - k >= 0; k++) {
        const j = i - k * W;
        if (moved(j)) continue;
        if ((body[j] >>> 24) > 40 && !labels[j]) up = j;
        break;
      }
      for (let k = 1; k <= maxFill && y + k < H; k++) {
        const j = i + k * W;
        if (moved(j)) continue;
        if ((body[j] >>> 24) > 40 && !labels[j]) down = j;
        break;
      }

      let fill = -1;
      const inTorso = x >= torsoL && x <= torsoR && y >= torsoT && y <= torsoB;
      if (left >= 0 && right >= 0 && (inTorso || (right - left) <= Math.max(5, A.bw * 0.12))) {
        fill = (i - left <= right - i) ? left : right;
      } else if (inTorso && up >= 0 && down >= 0) {
        fill = (i - up <= down - i) ? up : down;
      } else if (inTorso) {
        // Extend the torso behind an arm that covered its outer edge.
        const inward = x < S.center ? right : left;
        if (inward >= 0 && Math.abs(inward - i) <= A.bw * 0.16) fill = inward;
      }
      if (fill >= 0) body[i] = d[fill];
    }

    // Rounded shoulder caps overlap both layers, hiding the cut at each joint.
    for (const L of S.limbs) {
      if (L.empty || !(mask & (1 << (L.id - 1))) || L.central) continue;
      const px = L.pivot[0], py = L.pivot[1];
      const rad = Math.max(2.5, Math.min(A.bh * 0.055, A.bw * 0.10));
      for (let y = Math.max(0, Math.floor(py - rad)); y <= Math.min(H - 1, Math.ceil(py + rad)); y++) {
        for (let x = Math.max(0, Math.floor(px - rad)); x <= Math.min(W - 1, Math.ceil(px + rad)); x++) {
          if ((x - px) ** 2 + (y - py) ** 2 > rad * rad) continue;
          const i = y * W + x;
          if ((d[i] >>> 24) > 40) body[i] = d[i];
        }
      }
    }
    S.bodies[mask] = body;
    return body;
  }

  const SWING_PHASE = {
    u0:  ['w', 0.38], u1: ['w', 0.68], u15: ['w', 0.84], u2: ['w', 1],
    s1:  ['s', 0.30], s12: ['s', 0.62], s2: ['s', 0.86], s23: ['s', 0.94], s3: ['s', 1],
    r0:  ['r', 0.78], r1: ['r', 0.48], r2: ['r', 0.18]
  };

  function limbAngle(L, atk, primary, both) {
    const ph = SWING_PHASE[atk.k] || ['w', 0];
    const phase = ph[0], a = ph[1];
    const init = L.initial;
    let wind, strike1, strike2, follow;
    if (L.central) {
      // Valcor's sword points down between his hands. Lift it overhead, then sweep across.
      wind = 2.75; strike1 = 1.85; strike2 = -0.95; follow = -1.35;
    } else if (L.wing) {
      wind = init + 0.65; strike1 = init + 0.15; strike2 = init - 0.55; follow = init - 0.75;
    } else if (L.shield) {
      wind = init + 0.35; strike1 = init + 0.1; strike2 = init - 0.25; follow = init - 0.3;
    } else if (Math.abs(init) > 2.05) {
      // An upright staff or banner tilts back, then sweeps forward.
      wind = init + (init >= 0 ? -0.48 : 0.48);
      strike1 = init + (init >= 0 ? 0.35 : -0.35);
      strike2 = init >= 0 ? init + 1.15 : init - 1.15;
      follow = init >= 0 ? init + 1.40 : init - 1.40;
    } else {
      wind = atk.fam === 'ca' ? 2.65 : atk.fam === 'th' ? 1.65 : 2.45;
      strike1 = 1.65;
      strike2 = both ? -0.30 : -0.72;
      follow = both ? -0.55 : -1.05;
      if (atk.fam === 'th') { strike1 = 1.35; strike2 = 1.05; follow = 0.65; }
      if (atk.fam === 'ca') { strike1 = 1.85; strike2 = 1.25; follow = 0.85; }
    }
    let target;
    if (phase === 'w') target = init + (wind - init) * a;
    else if (phase === 's') {
      if (a <= 0.30) target = wind + (strike1 - wind) * (a / 0.30);
      else if (a <= 0.86) target = strike1 + (strike2 - strike1) * ((a - 0.30) / 0.56);
      else target = strike2 + (follow - strike2) * ((a - 0.86) / 0.14);
    } else target = init + (follow - init) * a;

    if (!primary && !both && !L.wing) {
      // The off hand braces in the opposite direction.
      const amount = phase === 'w' ? a : phase === 's' ? 1 - a * 0.5 : a;
      target = init + (L.shield ? 0.22 : 0.48) * amount;
    }
    return -L.side * (target - init);
  }

  // Sir Valcor: a two-handed greatsword sweep. Both armored forearms stay joined
  // to his elbows and to the hilt; the chest, cape and legs are restored behind them.
  const VALCOR = { data: null };
  const rgba76 = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
  function segDist76(x, y, ax, ay, bx, by) {
    const vx = bx - ax, vy = by - ay, ll = vx * vx + vy * vy;
    const t = ll ? Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / ll)) : 0;
    return Math.hypot(x - ax - t * vx, y - ay - t * vy);
  }
  function valcorLayers(A) {
    if (VALCOR.data === A.data) return VALCOR;
    const W = A.W, H = A.H, d = A.data;
    const body = new Uint32Array(d), sword = new Uint32Array(W * H);
    const removed = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let blade = false;
      if (y >= 103) {
        let half = 8;
        if (y > 178) half = Math.max(0, 8 * (202 - y) / 24);
        blade = Math.abs(x - 72.5) <= half + 0.5;
      } else if (y >= 98 && y <= 102) {
        blade = x >= 53 && x <= 92 && (y >= 99 || x <= 58 || x >= 87 || Math.abs(x - 72) <= 5);
      } else if (y >= 94 && y <= 97) {
        blade = (x >= 53 && x <= 57) || (x >= 88 && x <= 92) || (x >= 69 && x <= 76);
      } else if (y >= 65 && y <= 93) {
        blade = x >= 70 && x <= 75;
      }
      if (blade && (d[i] >>> 24)) sword[i] = d[i];

      const leftArm = x >= 40 && (segDist76(x, y, 40, 66, 69, 70) <= 5.5);
      const rightArm = x <= 105 && (segDist76(x, y, 105, 66, 74, 82) <= 6.2);
      const hands = x >= 64 && x <= 80 && y >= 65 && y <= 88;
      if (blade || leftArm || rightArm || hands) {
        body[i] = 0;
        removed[i] = 1;
      }
    }
    // Reconstruct the sword hilt, which is partly hidden by the gauntlets.
    for (let y = 65; y <= 98; y++) for (let x = 70; x <= 75; x++) {
      const i = y * W + x;
      if (x === 70 || x === 75) sword[i] = rgba76(22, 18, 28);
      else if (y < 69) sword[i] = rgba76(190, 185, 195);
      else sword[i] = (y % 4 === 0) ? rgba76(120, 105, 120) : rgba76(62, 48, 62);
    }

    // Fill the covered torso and cape from neighbouring original pixels.
    // Below the cape, the space between the legs remains transparent.
    const queue = new Int32Array(W * H);
    let qh = 0, qt = 0;
    const fillable = (x, y) => {
      if (y >= 103) {
        // A broad, jagged cape hem ends behind the knees; below it the legs are separate.
        const hem = 143 + [0, 2, 4, 1, 3, 5, 2, 0, 3, 1][Math.abs(x) % 10];
        return y <= hem && Math.abs(x - 72.5) <= 12;
      }
      return true;
    };
    const done = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (!removed[i] && (body[i] >>> 24) > 40) { done[i] = 1; queue[qt++] = i; }
    while (qh < qt) {
      const i = queue[qh++], x = i % W, y = (i / W) | 0;
      for (let k = 0; k < 4; k++) {
        const nx = x + (k === 0 ? -1 : k === 1 ? 1 : 0);
        const ny = y + (k === 2 ? -1 : k === 3 ? 1 : 0);
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (done[j] || !removed[j] || !fillable(nx, ny)) continue;
        done[j] = 1;
        body[j] = body[i];
        queue[qt++] = j;
      }
    }
    // Give the restored lower cape a coherent dark-red fold instead of stretched highlights.
    for (let y = 94; y < 162; y++) for (let x = 53; x <= 92; x++) {
      const i = y * W + x;
      if (!removed[i] || !fillable(x, y)) continue;
      const fold = Math.sin((x - 60) * 0.48);
      const shade = ((x * 3 + y * 5) % 7 === 0) ? 5 : 0;
      body[i] = rgba76(Math.round(48 + 15 * fold + shade), 10 + Math.round(shade / 3), 24 + Math.round(shade / 2));
    }
    // Restore a dark armored waist beneath the raised forearms.
    for (let y = 60; y < 94; y++) for (let x = 40; x <= 105; x++) {
      const i = y * W + x;
      if (!removed[i]) continue;
      if (x >= 55 && x <= 91) {
        const edge = x === 55 || x === 91;
        const plate = (y - 60) % 11;
        const v = edge ? 25 : plate === 0 ? 38 : 58 + Math.round(22 * (1 - Math.abs(x - 73) / 19)) + (plate === 1 ? 18 : 0);
        body[i] = rgba76(v, v - 3, v + 12);
      } else {
        const v = 35 + ((x + y) % 3) * 4;
        body[i] = rgba76(v + 18, v - 12, v);
      }
    }
    VALCOR.data = d; VALCOR.body = body; VALCOR.sword = sword;
    return VALCOR;
  }

  function valcorPose(atk) {
    // [grip x, grip y, sword rotation]; zero rotation points the blade down.
    const rest = [72, 77, 0];
    const wind = [116, 65, -2.80];
    const keys = {
      u0: null, u1: null, u15: null, u2: wind,
      s1: [116, 72, -1.65],
      s12: [99, 83, -0.75],
      s2: [75, 91, 0.30],
      s23: [58, 91, 0.85],
      s3: [43, 86, 1.35],
      r0: null, r1: null, r2: null
    };
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const ph = SWING_PHASE[atk.k] || ['w', 1];
    let q;
    if (ph[0] === 'w') q = mix(rest, wind, ph[1]);
    else if (ph[0] === 'r') q = mix(rest, keys.s3, ph[1]);
    else q = keys[atk.k].slice();
    if (atk.fam === 'ov') {
      // Plunge: lift the greatsword overhead, then drive it down in front.
      const high = [116, 63, -2.95];
      const low = [78, 99, -0.08];
      if (ph[0] === 'w') q = mix(rest, high, ph[1]);
      else if (ph[0] === 's') q = mix(high, low, Math.min(1, ph[1] / 0.62));
      else q = mix(rest, low, ph[1]);
    }
    if (atk.side < 0) q = [145 - q[0], q[1], -q[2]];
    return q;
  }

  function buildValcor(p, tex, A, atk) {
    if (A.W !== 144 || A.H !== 203) return null;
    const V = valcorLayers(A), W = A.W, H = A.H;
    const q = valcorPose(atk), ph = SWING_PHASE[atk.k] || ['w', 1];
    const phase = ph[0], amount = ph[1], dir = atk.side;
    let lean = 0, rise = 0;
    if (phase === 'w') { lean = dir * 0.055 * amount; rise = -0.02 * amount; }
    else if (phase === 's') { lean = -dir * (0.04 + 0.09 * amount); rise = 0.03 * amount; }
    else { lean = -dir * 0.11 * amount; rise = 0.025 * amount; }
    const weight = y => ss(0.02, 0.85, (A.bot - y) / A.bh);
    const dx = y => lean * A.bh * weight(y), dy = y => rise * A.bh * weight(y);
    const c = Math.cos(q[2]), s = Math.sin(q[2]);
    const gx = q[0] + dx(q[1]), gy = q[1] + dy(q[1]);

    const off = offsets(p, tex, A);
    let ox = off.ox, oy = off.oy;
    let minX = 0, maxX = tex.w - 1, minY = 0, maxY = tex.h - 1;
    const include = (x, y) => {
      if (x + ox < minX) minX = x + ox;
      if (x + ox > maxX) maxX = x + ox;
      if (y + oy < minY) minY = y + oy;
      if (y + oy > maxY) maxY = y + oy;
    };
    for (const [x, y] of [[52, 64], [93, 64], [52, 202], [93, 202]]) {
      include(gx + c * (x - 72) - s * (y - 77), gy + s * (x - 72) + c * (y - 77));
    }
    for (let i = 0; i < A.edge.length; i += 2) {
      const x = A.edge[i], y = A.edge[i + 1];
      if (V.body[y * W + x] >>> 24) include(x + dx(y), y + dy(y));
    }
    const sidePad = Math.ceil(Math.max(0, -minX, maxX - (tex.w - 1)));
    const topPad = Math.ceil(Math.max(0, -minY));
    const botPad = Math.ceil(Math.max(0, maxY - (tex.h - 1)));
    const fw = tex.w + sidePad * 2, fh = tex.h + topPad + botPad;
    ox += sidePad; oy += topPad;
    const out = new Uint32Array(fw * fh);
    for (let Y = 0; Y < fh; Y++) {
      let y = Y - oy;
      for (let it = 0; it < 2; it++) y = Y - oy - dy(y);
      const sy = Math.round(y);
      if (sy < 0 || sy >= H) continue;
      const shift = dx(sy);
      for (let X = 0; X < fw; X++) {
        const sx = Math.round(X - ox - shift);
        if (sx >= 0 && sx < W) out[Y * fw + X] = V.body[sy * W + sx];
      }
    }
    const putPixel = (x, y, color) => {
      const X = Math.round(x + ox), Y = Math.round(y + oy);
      if (X >= 0 && Y >= 0 && X < fw && Y < fh) out[Y * fw + X] = color;
    };

    if (phase === 's') {
      const start = valcorPose({ k: 'u2', fam: atk.fam, side: atk.side });
      const span = q[2] - start[2];
      const radius = 108;
      for (let j = 0; j <= 160; j++) {
        const u = j / 160, a = q[2] - span * 0.5 * (1 - u);
        const thick = 3.2 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.05));
        for (let k = -thick; k <= thick; k += 1) {
          const X = Math.round(gx - Math.sin(a) * (radius + k) + ox);
          const Y = Math.round(gy + Math.cos(a) * (radius + k) + oy);
          if (X < 0 || Y < 0 || X >= fw || Y >= fh) continue;
          const i = Y * fw + X;
          if (!(out[i] >>> 24)) out[i] = rgba76(255, 205, 190, Math.round(145 * u));
        }
      }
    }

    // Tapered, outlined steel plates sampled in Valcor's armor palette.
    const plate = (ax, ay, bx, by, ra, rb) => {
      const vx = bx - ax, vy = by - ay, len = Math.hypot(vx, vy) || 1;
      const nx = -vy / len, ny = vx / len;
      const rad = Math.max(ra, rb) + 1;
      for (let y = Math.floor(Math.min(ay, by) - rad); y <= Math.ceil(Math.max(ay, by) + rad); y++) {
        for (let x = Math.floor(Math.min(ax, bx) - rad); x <= Math.ceil(Math.max(ax, bx) + rad); x++) {
          const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (len * len)));
          const px = ax + vx * t, py = ay + vy * t;
          const dist = Math.hypot(x - px, y - py), r = ra + (rb - ra) * t;
          if (dist > r) continue;
          const side = ((x - px) * nx + (y - py) * ny) / Math.max(1, r);
          let col;
          if (dist > r - 1.15) col = rgba76(20, 17, 28);
          else if (t > 0.72 && t < 0.80) col = rgba76(125, 24, 38);
          else {
            const light = 1 - Math.abs(side + 0.35);
            const v = Math.round((48 + 145 * Math.max(0, light)) / 12) * 12;
            col = rgba76(Math.min(255, v), Math.min(255, v), Math.min(255, v + 14));
          }
          putPixel(x, y, col);
        }
      }
    };

    const handL = [gx - c * 0 - s * (70 - 77), gy + c * (70 - 77)];
    const handR = [gx - s * (82 - 77), gy + c * (82 - 77)];
    const arms = [
      { e: [38, 65], h: handL, side: -1 },
      { e: [107, 65], h: handR, side: 1 }
    ];
    for (const arm of arms) {
      const ex = arm.e[0] + dx(arm.e[1]), ey = arm.e[1] + dy(arm.e[1]);
      const hx = arm.h[0], hy = arm.h[1];
      // Bend outward when the hands are raised, keeping a natural elbow.
      const mx = (ex + hx) / 2 + arm.side * 5;
      const my = (ey + hy) / 2 + (hy < ey ? 2 : 5);
      plate(ex, ey, mx, my, 6.2, 5.2);
      plate(mx, my, hx, hy, 5.2, 4.2);
    }

    // Sword over the forearms, with both gauntlets closed around its hilt.
    const corners = [[52, 64], [93, 64], [52, 202], [93, 202]].map(([x, y]) =>
      [gx + c * (x - 72) - s * (y - 77), gy + s * (x - 72) + c * (y - 77)]);
    const l = Math.max(0, Math.floor(Math.min(...corners.map(v => v[0])) + ox - 1));
    const r = Math.min(fw - 1, Math.ceil(Math.max(...corners.map(v => v[0])) + ox + 1));
    const t = Math.max(0, Math.floor(Math.min(...corners.map(v => v[1])) + oy - 1));
    const b = Math.min(fh - 1, Math.ceil(Math.max(...corners.map(v => v[1])) + oy + 1));
    for (let Y = t; Y <= b; Y++) for (let X = l; X <= r; X++) {
      const x = X - ox - gx, y = Y - oy - gy;
      const sx = Math.round(72 + c * x + s * y), sy = Math.round(77 - s * x + c * y);
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
      const col = V.sword[sy * W + sx];
      if (col >>> 24) out[Y * fw + X] = col;
    }
    for (const h of [handL, handR]) {
      plate(h[0] - c * 3.5, h[1] - s * 3.5, h[0] + c * 3.5, h[1] + s * 3.5, 3.8, 3.8);
    }

    // Keep Valcor's helmet and face visible throughout every attack.
    for (let Y = 0; Y < fh; Y++) {
      let y = Y - oy;
      for (let it = 0; it < 2; it++) y = Y - oy - dy(y);
      const by = Math.round(y);
      if (by < 0 || by > 40) continue;
      const shift = dx(by);
      for (let bx = 57; bx <= 88; bx++) {
        const col = A.data[by * W + bx];
        if (!(col >>> 24)) continue;
        const X = Math.round(bx + shift + ox);
        if (X >= 0 && X < fw) out[Y * fw + X] = col;
      }
    }

    const result = finish(p, tex, A, out);
    if (sidePad || topPad || botPad) {
      result.w = fw; result.h = fh;
      result.f76 = { w: tex.w, h: tex.h, side: sidePad, top: topPad, bottom: botPad };
    }
    M.n.baked++;
    M.n.swings = (M.n.swings || 0) + 1;
    return result;
  }

  function buildSwing(p, tex, A, atk) {
    if (p.spr === 's_vknight') {
      const custom = buildValcor(p, tex, A, atk);
      if (custom) return custom;
    }
    const S = swingRig(p, A);
    const limbs = S.limbs.filter(L => !L.empty && L.count >= 6);
    if (!limbs.length) return null;

    const arms = limbs.filter(L => !L.wing && !L.shield);
    let primary = arms.find(L => L.central) || null;
    if (!primary) {
      const preferred = arms.filter(L => L.side === atk.side);
      primary = preferred.find(L => L.weapon) || preferred[0] || arms.find(L => L.weapon) || arms[0] || limbs[0];
    }
    // A named weapon remains the attacking hand even when the attack is mirrored by the renderer.
    const weapon = arms.find(L => L.weapon);
    if (weapon && !primary.weapon && p.family !== 'legacy') primary = weapon;

    const arch = p.info.arch;
    const both = atk.fam === 'ca' || atk.fam === 'ov' || atk.fam === 'pl' ||
      /zombie|werewolf|alphawolf|colossus|ghost|acolyte/.test(p.spr) ||
      arch === 'fly' || arch === 'float' || arch === 'spider';

    const ph = SWING_PHASE[atk.k] || ['w', 0];
    const phase = ph[0], amount = ph[1];
    const dir = primary.central ? atk.side : primary.side;
    let lean = 0, rise = 0;
    if (phase === 'w') { lean = dir * 0.055 * amount; rise = -0.025 * amount; }
    else if (phase === 's') { lean = -dir * (0.04 + 0.10 * amount); rise = 0.035 * amount; }
    else { lean = -dir * 0.12 * amount; rise = 0.03 * amount; }
    if (p.spr === 's_azombie') { lean *= 0.65; rise *= 0.5; }

    const W = A.W, H = A.H;
    const weight = y => {
      const v = (A.bot - y) / A.bh;
      return ss(p.spr === 's_azombie' ? 0.12 : 0.02, 0.85, v);
    };
    const bodyDX = lean * A.bh, bodyDY = rise * A.bh;

    let mask = 0;
    const moving = [];
    for (const L of limbs) {
      let angle = limbAngle(L, atk, L === primary, both);
      if (L.central) {
        // Mirror the two-handed sweep for left-handed attack frames.
        angle *= atk.side;
      }
      if (Math.abs(angle) < 0.001) continue;
      mask |= 1 << (L.id - 1);
      const px = L.pivot[0], py = L.pivot[1], w = weight(py);
      let tx = bodyDX * w, ty = bodyDY * w;
      if (L.central) {
        // Raise the grip during the wind-up and bring it forward through the strike.
        const lift = phase === 'w' ? amount : phase === 's' ? 1 - amount * 0.85 : amount * 0.15;
        ty -= A.bh * 0.20 * lift;
        tx += atk.side * A.bw * (phase === 'w' ? 0.16 * amount : phase === 's' ? 0.16 - 0.25 * amount : -0.09 * amount);
      }
      moving.push({ L, angle, c: Math.cos(angle), s: Math.sin(angle), tx, ty });
    }
    if (!moving.length) return null;

    const body = swingBody(S, A, mask);
    const off = offsets(p, tex, A);
    let ox = off.ox, oy = off.oy;

    // Expand only as much as needed, symmetrically at the sides, preserving pixel scale and feet.
    let minX = 0, maxX = tex.w - 1, minY = 0, maxY = tex.h - 1;
    for (const m of moving) {
      const L = m.L, px = L.pivot[0], py = L.pivot[1];
      for (let y = L.t; y <= L.b; y++) for (let x = L.l; x <= L.r; x++) {
        if (!(L.layer[y * W + x] >>> 24)) continue;
        const X = px + m.c * (x - px) - m.s * (y - py) + m.tx + ox;
        const Y = py + m.s * (x - px) + m.c * (y - py) + m.ty + oy;
        if (X < minX) minX = X; if (X > maxX) maxX = X;
        if (Y < minY) minY = Y; if (Y > maxY) maxY = Y;
      }
    }
    for (let i = 0; i < A.edge.length; i += 2) {
      const x = A.edge[i], y = A.edge[i + 1];
      if (mask & (1 << (S.labels[y * W + x] - 1)) && S.labels[y * W + x]) continue;
      const w = weight(y), X = x + bodyDX * w + ox, Y = y + bodyDY * w + oy;
      if (X < minX) minX = X; if (X > maxX) maxX = X;
      if (Y < minY) minY = Y; if (Y > maxY) maxY = Y;
    }
    const sidePad = Math.ceil(Math.max(0, -minX, maxX - (tex.w - 1)));
    const topPad = Math.ceil(Math.max(0, -minY));
    const botPad = Math.ceil(Math.max(0, maxY - (tex.h - 1)));
    const fw = tex.w + sidePad * 2, fh = tex.h + topPad + botPad;
    ox += sidePad; oy += topPad;
    const out = new Uint32Array(fw * fh);

    // Body and any limbs that remain at rest.
    const rowWeight = new Float32Array(fh);
    for (let Y = 0; Y < fh; Y++) {
      let y = Y - oy;
      for (let it = 0; it < 2; it++) y = Y - oy - bodyDY * weight(y);
      rowWeight[Y] = y;
    }
    for (let Y = 0; Y < fh; Y++) {
      const sy = Math.round(rowWeight[Y]);
      if (sy < 0 || sy >= H) continue;
      const shift = bodyDX * weight(sy);
      for (let X = 0; X < fw; X++) {
        const sx = Math.round(X - ox - shift);
        if (sx < 0 || sx >= W) continue;
        out[Y * fw + X] = body[sy * W + sx];
      }
    }

    // A short pixel-art slash trail sits behind the striking limb.
    if (phase === 's' && primary && !primary.wing && primary.radius > 8) {
      const m = moving.find(q => q.L === primary);
      if (m) {
        const L = primary, px = L.pivot[0] + m.tx, py = L.pivot[1] + m.ty;
        const baseAngle = Math.atan2(L.cy - L.pivot[1], L.cx - L.pivot[0]);
        const end = baseAngle + m.angle;
        const startAngle = limbAngle(L, { k: 'u2', fam: atk.fam, side: atk.side }, true, both) * (L.central ? atk.side : 1);
        let from = baseAngle + startAngle;
        // Follow the same sweep direction as the limb.
        if (Math.abs(end - from) > Math.PI * 1.5) from = end + (end > from ? -1 : 1);
        const span = end - from;
        const radius = L.radius * 0.88;
        const steps = Math.max(12, Math.ceil(Math.abs(span) * radius));
        const color = arch === 'float' ? 0xfff0e6b0 : arch === 'beast' ? 0xffd8d8f0 :
          p.info.d.boss ? 0xffb8d8ff : 0xffe8e8e8;
        const trail = Math.min(1, Math.abs(span) / 1.2);
        if (trail > 0.15) {
          const begin = end - span * 0.55;
          for (let j = 0; j <= steps; j++) {
            const u = j / steps, ang = begin + (end - begin) * u;
            const thick = Math.max(1, A.bh * 0.025) * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.05));
            for (let q = -thick; q <= thick; q += 1) {
              const rr = radius + q;
              const X = Math.round(px + Math.cos(ang) * rr + ox);
              const Y = Math.round(py + Math.sin(ang) * rr + oy);
              if (X < 0 || Y < 0 || X >= fw || Y >= fh) continue;
              const i = Y * fw + X;
              if (!(out[i] >>> 24)) {
                const alpha = Math.round(150 * u * (atk.k === 's3' ? 0.65 : 1));
                out[i] = ((alpha << 24) | (color & 0xffffff)) >>> 0;
              }
            }
          }
        }
      }
    }

    // Off hand first, attacking limb on top.
    moving.sort((a, b) => (a.L === primary ? 1 : 0) - (b.L === primary ? 1 : 0));
    for (const m of moving) {
      const L = m.L, px = L.pivot[0], py = L.pivot[1];
      const corners = [[L.l, L.t], [L.r, L.t], [L.l, L.b], [L.r, L.b]];
      let l = fw, r = 0, t = fh, b = 0;
      for (const [x, y] of corners) {
        const X = px + m.c * (x - px) - m.s * (y - py) + m.tx + ox;
        const Y = py + m.s * (x - px) + m.c * (y - py) + m.ty + oy;
        l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, Y); b = Math.max(b, Y);
      }
      l = Math.max(0, Math.floor(l - 1)); r = Math.min(fw - 1, Math.ceil(r + 1));
      t = Math.max(0, Math.floor(t - 1)); b = Math.min(fh - 1, Math.ceil(b + 1));

      // Bridge from the shoulder to the rotated limb using the limb's own colours.
      let sample = 0, best = 1e9;
      for (let y = L.t; y <= L.b; y++) for (let x = L.l; x <= L.r; x++) {
        const c = L.layer[y * W + x];
        if ((c >>> 24) < 80) continue;
        const dd = (x - px) ** 2 + (y - py) ** 2;
        if (dd < best) { best = dd; sample = c; }
      }
      const ax = px + bodyDX * weight(py), ay = py + bodyDY * weight(py);
      const bx = px + m.tx, by = py + m.ty;
      const bridge = Math.hypot(bx - ax, by - ay);
      if (sample && bridge > 1) {
        const rad = Math.max(2, Math.min(A.bh * (L.central ? 0.045 : 0.035), 10));
        const steps = Math.ceil(bridge);
        for (let j = 0; j <= steps; j++) {
          const cx = ax + (bx - ax) * j / steps + ox, cy = ay + (by - ay) * j / steps + oy;
          for (let y = Math.floor(cy - rad); y <= Math.ceil(cy + rad); y++) for (let x = Math.floor(cx - rad); x <= Math.ceil(cx + rad); x++) {
            if (x < 0 || y < 0 || x >= fw || y >= fh || (x - cx) ** 2 + (y - cy) ** 2 > rad * rad) continue;
            out[y * fw + x] = sample;
          }
        }
      }

      for (let Y = t; Y <= b; Y++) for (let X = l; X <= r; X++) {
        const x = X - ox - px - m.tx, y = Y - oy - py - m.ty;
        const sx = Math.round(px + m.c * x + m.s * y);
        const sy = Math.round(py - m.s * x + m.c * y);
        if (sx < L.l || sx > L.r || sy < L.t || sy > L.b) continue;
        const c = L.layer[sy * W + sx];
        if (c >>> 24) out[Y * fw + X] = c;
      }
    }

    const result = finish(p, tex, A, out);
    if (sidePad || topPad || botPad) {
      result.w = fw; result.h = fh;
      result.f76 = { w: tex.w, h: tex.h, side: sidePad, top: topPad, bottom: botPad };
    }
    M.n.baked++;
    M.n.swings = (M.n.swings || 0) + 1;
    return result;
  }

  function build(p, tex) {
    const A = anatomy(p.info);
    if (!A) return tex;
    const out = new Uint32Array(tex.w * tex.h);

    // Repaired/padded copies are regenerated from the same base pose.
    if (p.parts.length > 1) {
      const src = T[p.primary];
      if (src && src.f74 && src.f76 && src.d && src.f76.w === tex.w && src.f76.h <= tex.h) {
        const extra = tex.h - src.f76.h;
        const result = new Uint32Array(src.w * (src.h + extra));
        result.set(src.d, extra * src.w);
        M.n.copied++;
        const r = finish(p, tex, A, result);
        r.w = src.w; r.h = src.h + extra;
        r.f76 = { w: tex.w, h: tex.h, side: src.f76.side, top: src.f76.top, bottom: src.f76.bottom };
        return r;
      }
      if (src && src.f74 && src.w === tex.w && src.h <= tex.h && src.d) {
        out.set(src.d, (tex.h - src.h) * tex.w);
        M.n.copied++;
        return finish(p, tex, A, out);
      }
    }

    const atk = attackInfo(p);
    if (atk) {
      const swung = buildSwing(p, tex, A, atk);
      if (swung) return swung;
    }
    if (!legacyDeath(p, tex, A, out)) {
      const { ox, oy } = offsets(p, tex, A);
      const arch = p.info.arch, mound = p.spr === 's_azombie';
      let P = pose(p);

      // Keep the entire original silhouette inside the existing canvas without changing its scale.
      let k = 1;
      if (!fits(A, P, 1, tex, ox, oy, arch, mound)) {
        // A very small inward compression of the upper body can preserve a readable lean
        // on tightly cropped frames. Try it before reducing the whole motion.
        const compressed = Object.assign({}, P);
        compressed.spread -= Math.min(0.07, 0.025 + Math.abs(P.lean) * 0.65);
        if (P.stretch > 0) compressed.stretch *= 0.35;
        if (fits(A, compressed, 1, tex, ox, oy, arch, mound)) P = compressed;
        else {
          // Choose whichever candidate retains more of the intended movement.
          const search = candidate => {
            let lo = 0, hi = 1;
            for (let i = 0; i < 7; i++) {
              const mid = (lo + hi) * 0.5;
              if (fits(A, candidate, mid, tex, ox, oy, arch, mound)) lo = mid; else hi = mid;
            }
            return lo;
          };
          const k0 = search(P), k1 = search(compressed);
          if (k1 > k0 + 0.12) { P = compressed; k = k1; } else k = k0;
        }
      }
      P = Object.assign({}, scaled(P, k));

      // Evaluate the smooth inverse field on a fine grid, then interpolate between grid samples.
      const fw = tex.w, fh = tex.h, step = 4;
      const gw = Math.ceil((fw - 1) / step) + 1, gh = Math.ceil((fh - 1) / step) + 1;
      const gx = new Float32Array(gw * gh), gy = new Float32Array(gw * gh);
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
        const x = i * step - ox, y = j * step - oy;
        let sx = x, sy = y;
        for (let it = 0; it < 4; it++) {
          disp(A, P, sx, sy, arch, mound);
          sx = x - D[0]; sy = y - D[1];
        }
        gx[j * gw + i] = sx; gy[j * gw + i] = sy;
      }

      const ghostFade = p.family === 'legacy' && p.spr === 's_ghost' ?
        (p.key === 'd2' ? 6 : p.key === 'd3' ? 12 : 0) : 0;
      const W = A.W, H = A.H, src = A.data;
      for (let Y = 0; Y < fh; Y++) {
        const j = (Y / step) | 0, fy = (Y - j * step) / step;
        const r0 = j * gw, r1 = (j + 1 < gh ? j + 1 : j) * gw;
        for (let X = 0; X < fw; X++) {
          const i = (X / step) | 0, fx = (X - i * step) / step;
          const i1 = i + 1 < gw ? i + 1 : i;
          const a = r0 + i, b = r0 + i1, c = r1 + i, d = r1 + i1;
          const x0 = gx[a] + (gx[b] - gx[a]) * fx, x1 = gx[c] + (gx[d] - gx[c]) * fx;
          const y0 = gy[a] + (gy[b] - gy[a]) * fx, y1 = gy[c] + (gy[d] - gy[c]) * fx;
          const sx = Math.round(x0 + (x1 - x0) * fy), sy = Math.round(y0 + (y1 - y0) * fy);
          if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
          if (ghostFade && BAYER[(sy & 3) * 4 + (sx & 3)] < ghostFade) continue;
          out[Y * fw + X] = src[sy * W + sx];
        }
      }
      M.n.baked++;
    }
    return finish(p, tex, A, out);
  }

  function finish(p, tex, A, out) {
    const result = Object.assign({}, tex, { d: out, f74: 1 });
    // The base art already carries its own outline; do not add a second outline to the warped copy.
    if (A.t.m53o) result.m53o = 1;
    return result;
  }

  function convert(name, tex) {
    if (!tex || tex.f74 || !tex.d) return tex;
    const p = parse(name);
    if (!p) return tex;
    const t0 = performance.now();
    try {
      const result = build(p, tex);
      if (result !== tex) {
        suppressRepairs(name);
        try { if (typeof SPANS !== 'undefined') delete SPANS[name]; } catch (e) { }
        try { if (typeof CORE !== 'undefined') delete CORE[name]; } catch (e) { }
        try { if (Engine.masks) delete Engine.masks[name]; } catch (e) { }
      }
      M.ms += performance.now() - t0;
      return result;
    } catch (e) {
      fail(name, e);
      return tex;
    }
  }

  // One-shot setters intercept newly baked frames. Once written, each entry becomes an ordinary
  // data property, so rendering reads the cached texture directly.
  function arm(name) {
    if (Object.prototype.hasOwnProperty.call(T, name)) return;
    Object.defineProperty(T, name, {
      configurable: true, enumerable: false,
      get() { return undefined; },
      set(value) { put(name, convert(name, value)); }
    });
    if (!ARMED[name]) { ARMED[name] = 1; M.n.armed++; }
  }

  const common = ['i0', 'i1', 'a0L', 'a0R', 'a1L', 'a1R', 'a2L', 'a2R', 'hL', 'hR', 'cast',
    'd1', 'd2', 'd3', 'd4', 'd5', 'w1', 'w2', 'a20sL', 'a20sR'];
  const f6 = ['f6i1', 'f6w1h', 'f6w2h', 'f6a0L', 'f6a0R'];
  const m7 = ['m7wL', 'm7wR'];
  const m8 = ['m8plW', 'm8caW'];
  for (const s of ['L', 'R']) {
    for (const k of ['a1', 'a2', 'h']) f6.push('f6' + k + s);
    for (const k of ['a1h', 'a2h', 'rc', 'hh']) m7.push('m7' + k + s);
    for (const k of ['thW', 'thS', 'swW', 'swS']) m8.push('m8' + k + s);
  }
  const attack = ['u0', 'u1', 'u15', 'u2', 's1', 's12', 's2', 's23', 's3', 'r0', 'r1', 'r2'];
  const elastic = ['i0', 'i1', 'w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'u1', 'u2', 's1', 's2', 's3', 'r1', 'h1'].map(k => 's51_' + k);
  const rigCommon = ['idle', 'h0', 'h1', 'd1', 'd2', 'd3', 'd4', 'd5', 'gs'];
  for (let i = 0; i < 12; i++) rigCommon.push('w' + i, 'g' + i);

  const registered = Object.create(null);
  function armAll() {
    register();
    for (const spr in INFO) {
      if (registered[spr]) continue;
      registered[spr] = 1;
      const list = common.concat(f6, m7, m8, elastic);
      let boss = false, regular = false;
      for (const type in EDEF) if (EDEF[type] && EDEF[type].spr === spr) {
        if (EDEF[type].boss) boss = true; else regular = true;
      }
      if (boss) {
        for (const k of rigCommon) list.push('r24' + k);
        for (const f of ['swR', 'swL', 'ov', 'th', 'ca']) for (const k of attack) list.push('r24' + f + '.' + k);
      }
      if (regular) {
        for (const k of rigCommon.concat(attack)) list.push('r21' + k);
      }
      for (const k of list) {
        const n = spr + '@' + k;
        arm(n);
        if (k.startsWith('r21') || k.startsWith('r24')) {
          arm(n + '@s51'); arm(n + '@s56');
          arm(n + '@s51@s56'); arm(n + '@s56@s51');
        }
      }
    }
  }

  // These two background passes only repair the old cut-up rig frames.
  if (window.FNDX27) FNDX27.gap = false;
  if (window.FNDX29) FNDX29.seam = false;

  function ensure(name) {
    const t = T[name];
    if (!t || t.f74) return t;
    const p = parse(name);
    if (!p) return t;
    const result = convert(name, t);
    if (result !== t) put(name, result);
    return result;
  }

  for (const name of Object.keys(T)) ensure(name);
  armAll();

  // Boss frames are freed between levels. Rearm those entries before the next bake.
  const bossNames = Object.keys(ARMED).filter(n => {
    const p = parse(n);
    return p && (p.family === 'r24' || p.family === 'r21');
  });
  function rearm() {
    for (let i = 0; i < bossNames.length; i++) {
      const n = bossNames[i];
      if (!Object.prototype.hasOwnProperty.call(T, n)) arm(n);
    }
    if (Object.keys(EDEF).length !== defCount) { defCount = Object.keys(EDEF).length; armAll(); }
  }
  let defCount = Object.keys(EDEF).length;

  // Only the requested enemy can lose its rig frames between levels. Avoid scanning every
  // enemy's thousands of texture names whenever the background scheduler asks for a walk cycle.
  const bySprite = Object.create(null);
  for (const n of bossNames) {
    const spr = n.slice(0, n.indexOf('@'));
    (bySprite[spr] || (bySprite[spr] = [])).push(n);
  }
  const freedSprites = new Set();
  function rearmSprite(spr) {
    const list = bySprite[spr];
    if (!list) return;
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      if (!Object.prototype.hasOwnProperty.call(T, n)) arm(n);
    }
    freedSprites.delete(spr);
  }
  M._freed = spr => { freedSprites.add(spr); };
  M._restoreFreed = () => {
    if (freedSprites.size) for (const spr of freedSprites) rearmSprite(spr);
  };
  function wrapPrep(api, key) {
    if (!api || typeof api[key] !== 'function') return;
    const prev = api[key];
    const w = function (type) {
      const d = EDEF[type];
      if (d && d.spr) {
        // Already prepared jobs do not write any new frames.
        const existing = api.JOBS ? api.JOBS[type] : api.JOB ? api.JOB[type] : null;
        if (!existing || freedSprites.has(d.spr)) rearmSprite(d.spr);
      } else rearm();
      M._restoreFreed();
      if (Object.keys(EDEF).length !== defCount) { defCount = Object.keys(EDEF).length; armAll(); }
      return prev.apply(this, arguments);
    };
    for (const k of Object.keys(prev)) w[k] = prev[k];
    api[key] = w;
  }
  // Rearming every frame would be wasteful; do it only when a new rig is requested.
  wrapPrep(window.FNDR24 && FNDR24.api, 'want');
  wrapPrep(window.FNDW25 && FNDW25.api, 'want');

  // ---- Prepare enemy animations before the first playable frame ----
  const WARM = M.warm = { loads: 0, lastMs: 0, titleMs: 0, titleMax: 0, titleDone: false };
  const handJobs = Object.create(null);
  let warming = false, pendingLoad = false, warmedBoss = null;
  let stageTypes = null;
  M._deferRig = type => {
    if (typeof G === 'undefined' || !window.RUN || !RUN.on || RUN.hub || G.state !== 'play') return false;
    if (!stageTypes) return true;
    return !stageTypes.has(type);
  };
  M._deferSpr = spr => {
    if (typeof G === 'undefined' || !window.RUN || !RUN.on || RUN.hub || G.state !== 'play') return false;
    if (!stageTypes) return true;
    for (const type of stageTypes) if (EDEF[type] && EDEF[type].spr === spr) return false;
    return true;
  };
  const disabled = (name) => Q.get(name) === '0';

  function handGen(type) {
    const A = window.FNDR21 && FNDR21.on !== false && FNDR21.api;
    if (!A || !A.RIG[type] || !FNDR21.foes[type]) return null;
    const R = A.RIG[type], t = T[R.spr];
    if (!t || !t.d || t.w !== R.W || t.h !== R.H) return null;
    let J = handJobs[R.spr];
    if (J && J.R === R && J.t === t) return J;
    if (A.FR[R.spr]) return null;
    J = handJobs[R.spr] = { R, t, gen: null, F: null };
    J.gen = (function* () {
      const poses = R.poses.call(R);
      const lerp = (a, b, k) => {
        const o = {};
        for (const n of new Set(Object.keys(a || {}).concat(Object.keys(b || {})))) {
          const x = a && a[n] || {}, y = b && b[n] || {};
          o[n] = {
            a: (x.a || 0) + ((y.a || 0) - (x.a || 0)) * k,
            dx: (x.dx || 0) + ((y.dx || 0) - (x.dx || 0)) * k,
            dy: (x.dy || 0) + ((y.dy || 0) - (x.dy || 0)) * k,
            sy: (x.sy === undefined ? 1 : x.sy) + ((y.sy === undefined ? 1 : y.sy) - (x.sy === undefined ? 1 : x.sy)) * k
          };
        }
        return o;
      };
      if (poses.u1 && poses.u2) {
        poses.u0 = lerp({}, poses.u1, 0.5); poses.u15 = lerp(poses.u1, poses.u2, 0.5);
        poses.s12 = lerp(poses.s1, poses.s2, 0.5); poses.s23 = lerp(poses.s2, poses.s3, 0.5);
        poses.r0 = lerp(poses.s3, poses.r1, 0.5); poses.r2 = lerp(poses.r1, {}, 0.5);
        poses.h0 = lerp({}, poses.h1, 0.5);
      }
      const F = {}, R2 = Object.create(R);
      for (const k of Object.keys(poses)) {
        R2.poses = () => ({ [k]: poses[k] });
        Object.assign(F, A.bake(R2, t));
        yield;
      }
      J.F = F;
      A.FR[R.spr] = F;
    })();
    return J;
  }
  M._readyRig = (R, t) => {
    const J = handJobs[R.spr];
    if (!J || J.R !== R || J.t !== t) return null;
    while (!J.gen.next().done) { }
    return J.F;
  };

  function* typeGen(type) {
    const d = EDEF[type];
    if (!d || !d.spr || !T[d.spr] || !T[d.spr].d) return;
    const spr = d.spr;
    M._restoreFreed();
    const A21 = window.FNDR21 && FNDR21.on !== false && FNDR21.api;
    const A24 = window.FNDR24 && FNDR24.on !== false && FNDR24.api;
    const AW = window.FNDW25 && FNDW25.on && FNDW25.api;
    if (d.boss) {
      if (A24 && A24.RIG[type]) {
        A24.want(type);
        let guard = 0;
        while (A24.Q_.length && guard++ < 20000) { A24.step(); yield; }
      }
    } else if (A21) {
      if (A21.RIG[type]) {
        const J = handGen(type);
        if (J) while (!J.gen.next().done) yield;
      } else if (A21.autoWant && FNDR21.auto.on) {
        A21.autoWant(type);
        let guard = 0;
        while (A21.autoQ.length && guard++ < 200) { A21.autoStep(); yield; }
      }
    }
    if (AW) {
      AW.want(type);
      let guard = 0;
      while (AW.Q_.length && guard++ < 20000) { AW.step(); yield; }
    }
    const S51 = window.FNDS51;
    if (S51 && S51.on) {
      if (S51.k.elastic && !S51.elastic[spr]) { S51.bakeType(type); yield; }
      if (S51.k.repair && S51._repairRig) {
        const tag = d.boss ? '@r24' : '@r21';
        if (T[spr + tag + 'u2']) {
          for (const suf of ['u1', 'u15', 'u2', 's1', 's12', 's2', 's23', 's3', 'r0', 'r1', 'r2']) {
            const k = spr + tag + suf;
            if (T[k] && !S51.repaired[k]) {
              S51._repairRig(k, suf[0] === 's', 1);
              yield;
            }
          }
        }
      }
    }
    const S56 = window.FNDS56;
    if (S56 && S56.on && S56.k.anim && S56._prewarm && (d.boss || (A21 && A21.RIG[type]))) {
      S56._prewarm(spr, !!d.boss);
      yield;
    }
    // Repaired @s56 copies are otherwise created the first time an attack frame is drawn.
    if (S51 && S51.on && S51.k.repair && S51._repairRig) {
      const prefix = spr + '@';
      for (const name of Object.keys(T)) {
        if (name.indexOf(prefix) !== 0 || name.indexOf('@s56') < 0 || name.indexOf('@s51') >= 0) continue;
        if (S51.repaired[name] || !parse(name)) continue;
        const tail = name.slice(name.lastIndexOf('@') + 1);
        S51._repairRig(name, /^s/.test(tail) || /\.s/.test(name), 1);
        yield;
      }
    }
    const I = window.FNDI;
    if (I && I.on !== false && I._build && !I.frames[spr]) {
      try { I._build(spr); } catch (e) { fail('prewarm fndI ' + spr, e); }
      yield;
    }
    const F6 = window.FNDF6;
    if (F6 && F6.on !== false && !F6.frames[spr]) {
      try {
        if (F6._buildMid) F6._buildMid(spr);
      } catch (e) { fail('prewarm fndF6 ' + spr, e); }
      yield;
    }
    const M7 = window.FNDM7;
    if (M7 && M7.on !== false && M7._build && !M7.frames[spr]) {
      try { M7._build(spr); } catch (e) { fail('prewarm fndM7 ' + spr, e); }
      yield;
    }
    const M8 = window.FNDM8;
    if (M8 && M8.on !== false && M8._build && !M8.frames[spr]) {
      try { M8._build(spr); } catch (e) { fail('prewarm fndM8 ' + spr, e); }
      yield;
    }
  }

  function finishGen(g, where) {
    try { while (!g.next().done) { } }
    catch (e) { fail(where, e); }
  }

  function prewarmStage() {
    if (warming || typeof G === 'undefined' || !G.enemies || !window.RUN || !RUN.on || RUN.hub) return;
    warming = true;
    const t0 = performance.now();
    try {
      M._restoreFreed();
      const types = new Set();
      for (const e of G.enemies) if (e && e.type && EDEF[e.type]) types.add(e.type);
      if (G.boss && G.boss.type && EDEF[G.boss.type]) types.add(G.boss.type);
      // Only this stage's enemies are prepared here. The delayed installers must not
      // bake the rest of the roster while this stage is being played.
      stageTypes = types;
      for (const type of types) finishGen(typeGen(type), 'prewarm ' + type);
      const A20 = window.FNDA20;
      if (A20 && A20.on !== false && A20._build) {
        try { A20._build(); } catch (e) { fail('prewarm fndA20', e); }
      }
      warmedBoss = G.boss;
      pendingLoad = false;
      WARM.loads++;
    } finally {
      warming = false;
      WARM.lastMs = Math.round(performance.now() - t0);
    }
  }
  M.prewarm = prewarmStage;

  // Internal boss scheduling calls its own want(), so also restore hooks when a level is built.
  function wrapGlobal(name) {
    const prev = window[name];
    if (typeof prev !== 'function' || prev._fndS74) return;
    const w = function () {
      M._restoreFreed();
      if (Object.keys(EDEF).length !== defCount) { defCount = Object.keys(EDEF).length; armAll(); }
      const result = prev.apply(this, arguments);
      if (typeof G !== 'undefined' && window.RUN && RUN.on && !RUN.hub && G.state === 'play') {
        if (pendingLoad || G.boss !== warmedBoss) prewarmStage();
      }
      return result;
    };
    for (const k of Object.keys(prev)) w[k] = prev[k];
    w._fndS74 = 1;
    window[name] = w;
  }
  wrapGlobal('newRun'); wrapGlobal('nextStage'); wrapGlobal('leaveHubForRun');

  // Direct-stage links and restored runs can enter a level through newGame(). Mark the level
  // there and prepare it before its first rendered frame.
  let myNewGame = null;
  function hookNewGame() {
    if (typeof newGame !== 'function' || newGame._fndS74NewGame) return;
    const prev = newGame;
    const w = function () {
      M._restoreFreed();
      const result = prev.apply(this, arguments);
      pendingLoad = true;
      return result;
    };
    for (const k of Object.keys(prev)) w[k] = prev[k];
    w._fndS74NewGame = 1;
    myNewGame = w;
    newGame = w;
  }
  hookNewGame();

  let myFrame = null;
  function hookFrame() {
    if (typeof frameInner !== 'function' || frameInner._fndS74Frame) return;
    const prev = frameInner;
    const w = function (now) {
      if (pendingLoad && typeof G !== 'undefined' && window.RUN && G.state === 'play') {
        if (RUN.on && !RUN.hub) {
          prewarmStage();
          // Loading time must not become a movement or controller jump on the first frame.
          if (typeof lastT !== 'undefined') lastT = now;
        } else pendingLoad = false;
      }
      return prev.apply(this, arguments);
    };
    for (const k of Object.keys(prev)) w[k] = prev[k];
    w._fndS74Frame = 1;
    myFrame = w;
    frameInner = w;
  }
  hookFrame();

  // Use the title screen to prepare the regular enemies without blocking its rendering.
  let titleGen = null, titleTimer = 0;
  function* titleWork() {
    if (window.FNDR21 && FNDR21.on !== false && FNDR21.api) {
      const order = Object.keys(FNDR21.api.RIG);
      const first = ['zombie', 'bat', 'azombie', 'skeleton'];
      order.sort((a, b) => (first.includes(a) ? first.indexOf(a) : 99) - (first.includes(b) ? first.indexOf(b) : 99));
      for (const type of order) {
        if (EDEF[type] && !EDEF[type].boss) yield* typeGen(type);
      }
    }
  }
  function titleTick() {
    titleTimer = 0;
    if (typeof G === 'undefined' || G.state !== 'title') {
      if (!WARM.titleDone) titleTimer = setTimeout(titleTick, 500);
      return;
    }
    if (document.hidden) { titleTimer = setTimeout(titleTick, 500); return; }
    const t0 = performance.now();
    try {
      if (!titleGen) titleGen = titleWork();
      do {
        if (titleGen.next().done) { WARM.titleDone = true; break; }
      } while (performance.now() - t0 < 2);
    } catch (e) { fail('title prewarm', e); WARM.titleDone = true; }
    const dt = performance.now() - t0;
    WARM.titleMs += dt;
    WARM.titleMax = Math.max(WARM.titleMax, dt);
    if (!WARM.titleDone) titleTimer = setTimeout(titleTick, 32);
  }
  titleTimer = setTimeout(titleTick, 300);

  // Safety net for an overwritten or freed-and-rebaked frame: convert before its first draw.
  // Cached frames only require a property check; no per-frame objects are allocated.
  function check(s) {
    if (!s || !(s.ent || s.entB || s.entD)) return;
    const t = T[s.tex];
    if (t && !t.f74) {
      const p = parse(s.tex);
      if (p) { M.n.fallback++; ensure(s.tex); }
    }
  }
  const drawSaved = [];
  let myDraw = null;
  let drawInstalled = false;
  function hookDraw() {
    if (drawInstalled || typeof drawSprites !== 'function') return;
    const prev = drawSprites;
    const w = function (cam, S) {
      if (!S) return prev.apply(this, arguments);
      const base = drawSaved.length;
      let changed = 0;
      try {
        for (let i = 0; i < S.length; i++) {
          const s = S[i];
          if (s && s._f76Scaled) continue;
          check(s);
          if (!s || !(s.ent || s.entB || s.entD)) continue;
          const t = T[s.tex];
          if (t && t.f76 && !s.sub) {
            const e = t.f76, w = s.w, h = s.h;
            if (base + changed === drawSaved.length) drawSaved.push({ s: null, w: 0, h: 0, z: 0 });
            const saved = drawSaved[base + changed++];
            saved.s = s; saved.w = w; saved.h = h; saved.z = s.z;
            s._f76Scaled = true;
            s.w = w * t.w / e.w;
            s.h = h * t.h / e.h;
            s.z -= h * e.bottom / e.h;
          }
        }
        return prev.apply(this, arguments);
      } finally {
        for (let i = changed - 1; i >= 0; i--) {
          const saved = drawSaved[base + i], s = saved && saved.s;
          if (s) { s.w = saved.w; s.h = saved.h; s.z = saved.z; s._f76Scaled = false; }
          if (saved) saved.s = null;
        }
        drawSaved.length = base;
      }
    };
    for (const k of Object.keys(prev)) w[k] = prev[k];
    w._fndS74 = 1;
    myDraw = w;
    drawSprites = w;
    drawInstalled = true;
  }
  hookDraw();

  // Base sprites can also be selected with the renderer's legacy leg shear. Keep that motion continuous.
  let myEV = null;
  function hookEV() {
    if (typeof enemyVisual !== 'function' || enemyVisual === myEV) return;
    const prev = enemyVisual;
    const w = function (e) {
      const v = prev.apply(this, arguments);
      if (v && e && e.d && v.legs && INFO[e.d.spr]) {
        const lg = v.legs;
        v.skew = (v.skew || 0) + lg * 0.22;
        v.legs = 0;
      }
      return v;
    };
    for (const k of Object.keys(prev)) w[k] = prev[k];
    w._fndS74 = 1;
    myEV = w;
    enemyVisual = w;
    try { if (window.GAME && GAME.dbg && GAME.dbg.enemyVisual === prev) GAME.dbg.enemyVisual = w; } catch (e) { }
  }
  hookEV();

  let polls = 0;
  const timer = setInterval(() => {
    try {
      M._restoreFreed();
      if (Object.keys(EDEF).length !== defCount) { defCount = Object.keys(EDEF).length; armAll(); }
      wrapGlobal('newRun'); wrapGlobal('nextStage'); wrapGlobal('leaveHubForRun');
      hookNewGame(); hookFrame(); hookDraw(); hookEV();
      if (!WARM.loads && typeof G !== 'undefined' && window.RUN && RUN.on && !RUN.hub && G.state === 'play' && G.enemies) prewarmStage();
    } catch (e) { fail('install', e); }
    if (++polls >= 40) {
      clearInterval(timer);
      setInterval(() => { try {
        M._restoreFreed();
        if (Object.keys(EDEF).length !== defCount) { defCount = Object.keys(EDEF).length; armAll(); }
        wrapGlobal('newRun'); wrapGlobal('nextStage'); wrapGlobal('leaveHubForRun');
        hookNewGame(); hookFrame(); hookDraw(); hookEV();
        if (!WARM.loads && typeof G !== 'undefined' && window.RUN && RUN.on && !RUN.hub && G.state === 'play' && G.enemies) prewarmStage();
      } catch (e) { fail('rearm', e); } }, 1000);
    }
  }, 500);

  M.ensure = ensure;
  M.scan = function () { let n = 0; for (const name of Object.keys(T)) { const t = T[name]; if (t && !t.f74 && parse(name)) { ensure(name); n++; } } return n; };
  M.parse = parse;
  M._offset = name => {
    const p = parse(name), t = T[name]; if (!p || !t) return null;
    const A = anatomy(p.info);
    const base = t.f76 ? { w: t.f76.w, h: t.f76.h } : t;
    const o = offsets(p, base, A);
    if (t.f76) { o.ox += t.f76.side; o.oy += t.f76.top; }
    return o;
  };
  M.st = () => ({ v: M.v, on: M.on, enemies: Object.keys(EDEF).length, sprites: Object.keys(INFO).length,
    n: Object.assign({}, M.n), ms: Math.round(M.ms), err: M.err.slice() });
})();
