# LineSplit for PixInsight

**0.2.1 · Experimental · Unsigned** — NAAMAH Systems

LineSplit extracts relative emission maps from linear RGB integrations taken with an ASI585MC Pro and Optolong L-eNhance or L-Synergy filters. The interface is in Italian. The response coefficients are approximate. Do not use the maps for calibrated flux ratios.

## Install on PixInsight 1.9.6

1. Open Resources → Updates → Manage Repositories and add this URL, including its trailing slash.

   `https://raw.githubusercontent.com/naamah75/LineSplit/main/updates/`

2. Run Resources → Updates → Check for Updates. If your installation accepts unsigned packages, select LineSplit and apply the update.
3. Restart PixInsight. Look under Script → NAAMAH Systems for **LineSplit**.

If unsigned updates are unavailable, download the [0.2.1 package](updates/LineSplit-0.2.1.zip), extract it and keep the SVG next to LineSplit.js and choose the script under `src/scripts/LineSplit/` with Execute Script File. Follow your installation's security policy.

## Use

Select one or both linear RGB masters after background subtraction. For two inputs, verify registration and identical cropping first. Use copies without active masks, color calibration or stretching.

| Input | Main maps | Optional checks |
|---|---|---|
| L-eNhance | Hα, OIII | Hβ |
| L-Synergy | SII, OIII | — |
| Both | Hα, OIII from L-Synergy, SII | Hβ and OIII from L-eNhance |

Choose Standard for the main maps, Completa con controlli for all available maps, or Personalizzata to select individual maps. Set the image ID prefix and choose Float32 or Float64. The latter enables double precision in PixelMath.

Drag the triangle to the workspace to store an instance. Check the restored view IDs before applying. Click the square to extract, the document icon for help or the arrows to reset.

Save floating-point XISF files. Use the XISF input hint `no-normalize` when reopening files. Standard opening clipped negative values and samples above one in local tests on build 1727. The two OIII maps have independent scales.

[Guida e limiti in italiano](src/LEGGIMI.md)

## Development

Run `python build.py` with Python 3.10+ and Node.js available. This runs the numerical tests and builds the unsigned ZIP and XRI catalog. The package adds PixInsight menu directives to the JavaScript source. Run `node test.cjs` from `src` to test only the solver. The Node tests cover 2,000 synthetic vectors and rejection of duplicate columns.

Version 0.2.1 adds the LineSplit icon and moves the script to NAAMAH Systems. If the former XISF helper from 0.1.1 is still installed, rename only src/scripts/LineSplit/ApriXISF.js to ApriXISF.js.disabled and restart PixInsight. The extraction code was tested locally in PixInsight 1.9.6 build 1727 on Windows. The unsigned update channel is experimental. No certification for this product is claimed.
