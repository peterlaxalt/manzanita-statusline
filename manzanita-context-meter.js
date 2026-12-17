// Each dot has seven visible stages, from a ring to solid fill.
const glyphs = '·∘•○◔◑◕●';
const colors = {
  green: ['#484848', '#365C42', '#40834E', '#449657', '#49AD60', '#50C96C', '#59DC79', '#65ED87'],
  amber: ['#484848', '#605438', '#826D39', '#A58A40', '#C3A048', '#D9B34F', '#EDC45B', '#FFD36A'],
  red: ['#484848', '#633B39', '#85433E', '#A74C44', '#C7584E', '#DF6459', '#F57165', '#FF8073'],
};

module.exports = function contextMeter(value, length) {
  const pct = Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : 0;
  const palette = pct < 75 ? colors.green : pct < 90 ? colors.amber : colors.red;
  const stages = glyphs.length - 1;
  const progress = Math.round(length * stages * pct / 100);
  const solid = Math.floor(progress / stages);
  const partial = progress % stages;
  const empty = length - solid - Number(partial > 0);
  return {
    pct,
    color: palette[stages],
    dots: [
      { value: glyphs[stages].repeat(solid), color: palette[stages] },
      { value: partial ? glyphs[partial] : '', color: palette[partial] },
      { value: glyphs[0].repeat(empty), color: palette[0] },
    ].filter(dot => dot.value),
  };
};
