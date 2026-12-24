require("oil").setup({
	view_options = { show_hidden = true },
	delete_to_trash = true,
	watch_for_changes = true,
	skip_confirm_for_simple_edits = true,
	use_default_keymaps = false,
	keymaps = {
		["<CR>"] = "actions.select",
		["cd"] = { "actions.tcd", mode = { "n" } },
		["-"] = "actions.parent",
		["C"] = { "actions.copy_to_system_clipboard", mode = { "n", "x" } },
		["P"] = "actions.paste_from_system_clipboard",
		["gx"] = "actions.open_external",
	},
	buf_options = { bufhidden = "", buflisted = false },
})

vim.keymap.set('n', '-', "<CMD>Oil<CR>", { desc = "Oil: Open parent directory" })
