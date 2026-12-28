require("snacks").setup({
	picker = {
		layout = { preset = "ivy", preview = "main" },
		hidden = true,
		ignored = true,
		icons = { files = { enabled = false } },
		win = {
			input = {
				keys = { ["<Esc>"] = { "close", mode = { "i", "n" } }, },
			},
		},
	},
	bigfile = { enabled = true, notify = false },
})

local picker, map = Snacks.picker, vim.keymap.set

map("n", "<leader><space>", picker.pick, { desc = "Pickers" })
map("n", "<leader>f", function() picker.files({ hidden = true }) end, { desc = "Find files" })
map("n", "<leader>/", function() picker.grep({ ignored = false }) end, { desc = "Grep" })
map("n", "<leader>b", function() picker.buffers({ current = false }) end, { desc = "Find buffers" })
map("n", "<leader>'", picker.resume, { desc = "Resume last picker" })
map("n", "<leader>j", picker.jumps, { desc = "Jumps" })
map("n", "<leader>?", picker.keymaps, { desc = "Keymaps" })
map("n", "<leader>h", picker.help, { desc = "Help Pages" })
map("n", "<leader>d", picker.diagnostics_buffer, { desc = "Diagnostics (buffer)" })
map("n", "<leader>D", picker.diagnostics, { desc = "Diagnostics (workspace)" })
map({ "n", "x" }, "<leader>*", function() picker.grep_word({ ignored = false }) end, { desc = "Grep word" })
map("n", "<leader>i", picker.icons, { desc = "Icons" })
map("n", "<leader>v", function() picker.git_status({ ignored = false }) end, { desc = "Git Status" })
map("n", "<leader>gd", picker.git_diff, { desc = "Git diff hunks" })
