require("@nomicfoundation/hardhat-toolbox");

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.17",
  networks: {
    hardhat: {},
    localhost: {
      url: "http://127.0.0.1:8545",
    },
    ganache: {
      url: "http://127.0.0.1:7545",
      accounts: process.env.GANACHE_PRIVATE_KEYS
        ? process.env.GANACHE_PRIVATE_KEYS.split(",").map((k) => k.trim())
        : [],
    },
  },
};
