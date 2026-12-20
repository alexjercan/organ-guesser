const path = require("node:path");
const HtmlWebpackPlugin = require("html-webpack-plugin");

module.exports = {
  entry: {
    index: "./src/index.ts",
    about: "./src/about.ts",
    profile: "./src/profile.ts",
  },
  output: {
    path: path.resolve(__dirname, "dist"),
    filename: "[name].[contenthash].js",
    publicPath: "./",
    clean: true,
  },
  resolve: { extensions: [".ts", ".js"] },
  module: {
    rules: [
      { test: /\.ts$/, exclude: /node_modules/, use: "ts-loader" },
      { test: /\.css$/, use: ["style-loader", "css-loader", "postcss-loader"] },
    ],
  },
  plugins: [
    { page: "index", filename: "index.html", publicPath: "./" },
    {
      page: "index",
      filename: "practice/index.html",
      publicPath: "../",
      practice: true,
    },
    { page: "about", filename: "about.html", publicPath: "./" },
    { page: "profile", filename: "profile/index.html", publicPath: "../" },
  ].map(
    ({ page, filename, publicPath, practice = false }) =>
      new HtmlWebpackPlugin({
        template: `./src/${page}.html`,
        filename,
        chunks: [page],
        publicPath,
        templateParameters: { basePath: publicPath, practice },
      }),
  ),
};
