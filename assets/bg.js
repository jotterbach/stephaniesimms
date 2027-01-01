// Shifts the three background washes a little on every page load.
(function () {
  var r = function (a, b) { return (a + Math.random() * (b - a)).toFixed(1); };
  var s = document.documentElement.style;
  s.setProperty('--x1', r(55, 88) + '%'); s.setProperty('--y1', r(-8, 6) + '%'); s.setProperty('--s1', r(58, 82) + '%');
  s.setProperty('--x2', r(0, 22) + '%'); s.setProperty('--y2', r(20, 52) + '%'); s.setProperty('--s2', r(50, 70) + '%');
  s.setProperty('--x3', r(78, 100) + '%'); s.setProperty('--y3', r(58, 92) + '%'); s.setProperty('--s3', r(45, 65) + '%');
})();
