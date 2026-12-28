local gs = require("gitsigns")

gs.setup({
	signs_staged_enable = false,
	on_attach = function(bufnr)
		local function map(lhs, rhs, desc, mode)
			vim.keymap.set(mode or "n", lhs, rhs, { buffer = bufnr, desc = "Gitsigns: " .. desc })
		end

		map("]c", function() gs.nav_hunk("next") end, "Next change")
		map("[c", function() gs.nav_hunk("prev") end, "Previous change")
		map("ih", gs.select_hunk, "Select hunk", { "o", "x" })

		map("<leader>gh", gs.preview_hunk, "Preview hunk")
		map("<leader>tb", gs.toggle_current_line_blame, "Toggle current line blame")
		map("<leader>ts", gs.toggle_signs, "Toggle signs")
		map("<leader>gb", gs.blame_line, "Blame line")
		map("<leader>gB", gs.blame, "Git blame")

		map("<leader>gs", gs.stage_hunk, "Stage hunk")
		map("<leader>gr", gs.reset_hunk, "Reset hunk")
		map("<leader>gu", gs.undo_stage_hunk, "Undo stage hunk")
		map("<leader>gS", gs.stage_buffer, "Stage buffer")
		map("<leader>gR", gs.reset_buffer, "Reset buffer")
	end,
})
