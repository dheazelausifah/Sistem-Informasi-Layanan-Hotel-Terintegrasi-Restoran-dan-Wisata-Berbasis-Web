// module.exports = function override(config, env) {
//   if (!config.module) return config;

//   // Cari rule eslint yang terkait react-hooks dan matikan exhaustive-deps
//   const eslintRule = config.module.rules.find((rule) => {
//     return rule.use && rule.use.some((use) => use.options && use.options.rules);
//   });

//   if (eslintRule) {
//     eslintRule.use.forEach((use) => {
//       if (use.options && use.options.rules) {
//         use.options.rules["react-hooks/exhaustive-deps"] = "off";
//       }
//     });
//   }

//   return config;
// };
