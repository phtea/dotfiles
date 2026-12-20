vim.cmd[[
	set ignorecase smartcase number relativenumber tabstop=2 shiftwidth=2 signcolumn=yes pumheight=10
	set path+=** cursorline switchbuf=useopen confirm
	set undofile noswapfile winborder=single tm=10000
]]

vim.opt.langmap = "ёйцукенгшщзхъфывапролджэячсмитьбю;`qwertyuiop[]asdfghjkl\\;'zxcvbnm\\,.,ЁЙЦУКЕНГШЩЗХЪФЫВАПРОЛДЖЭЯЧСМИТЬБЮ;~QWERTYUIOP{}ASDFGHJKL:\"ZXCVBNM<>"

-- Filetype mappings
vim.filetype.add({ pattern = { [".*%.yml%..*"] = "yaml", }})
