const { resolve } = require("node:path")
const {
  DEFAULT_METADATA_URL,
  acquireCatalog,
} = require("./catalog-acquisition.cjs")

function parseArguments(argumentsList) {
  const options = { metadataUrl: DEFAULT_METADATA_URL }
  for (let index = 0; index < argumentsList.length; index += 1) {
    const argument = argumentsList[index]
    if (argument !== "--metadata-url" || !argumentsList[index + 1]) {
      throw new Error(
        "Usage: npm run catalog:download -- [--metadata-url <https-url>]",
      )
    }
    options.metadataUrl = argumentsList[index + 1]
    index += 1
  }
  return options
}

async function main() {
  const options = parseArguments(process.argv.slice(2))
  const outputDirectory = resolve(__dirname, "../../../catalog-downloads")
  const report = await acquireCatalog({ ...options, outputDirectory })
  const failedColors = report.colors.filter((color) => color.status === "failed")
  console.log(
    JSON.stringify(
      {
        outputDirectory: report.outputDirectory,
        metadata: report.metadata,
        colors: {
          succeeded: report.colors.length - failedColors.length,
          failed: failedColors,
        },
        imageImportManifestCreated: false,
      },
      null,
      2,
    ),
  )
  if (failedColors.length) {
    process.exitCode = 1
  }
}

main().catch((error) => {
  console.error(`Catalog acquisition failed: ${error.message}`)
  process.exitCode = 1
})
