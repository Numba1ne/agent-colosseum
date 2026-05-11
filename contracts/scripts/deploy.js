const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  // 1. ArenaToken — 1 million tokens
  const ArenaToken = await ethers.getContractFactory("ArenaToken");
  const token = await ArenaToken.deploy(ethers.parseEther("1000000"));
  await token.waitForDeployment();
  console.log("ArenaToken:", await token.getAddress());

  // 2. AgentRegistry
  const AgentRegistry = await ethers.getContractFactory("AgentRegistry");
  const registry = await AgentRegistry.deploy();
  await registry.waitForDeployment();
  console.log("AgentRegistry:", await registry.getAddress());

  // 3. TradingArena
  const TradingArena = await ethers.getContractFactory("TradingArena");
  const arena = await TradingArena.deploy(await token.getAddress());
  await arena.waitForDeployment();
  console.log("TradingArena:", await arena.getAddress());

  // 4. Seed liquidity — 100k tokens + 10 STT
  await token.approve(await arena.getAddress(), ethers.parseEther("100000"));
  await arena.addLiquidity(ethers.parseEther("100000"), { value: ethers.parseEther("10") });
  console.log("Liquidity seeded");

  // 5. Deploy 4 AgentVaults
  const AgentVault = await ethers.getContractFactory("AgentVault");
  const personalities = ["momentum", "contrarian", "arb", "coalition"];
  const names        = ["Momentum Maven", "Contrarian Carl", "Arbitrage Alice", "Coalition King"];
  const vaults = [];

  for (let i = 0; i < 4; i++) {
    const vault = await AgentVault.deploy(await token.getAddress(), await arena.getAddress());
    await vault.waitForDeployment();
    const addr = await vault.getAddress();
    vaults.push(addr);
    await registry.register(names[i], personalities[i], addr);
    console.log(`${names[i]} vault: ${addr}`);
  }

  // 6. Leaderboard — register all agents so scores are verifiable on-chain
  const Leaderboard = await ethers.getContractFactory("Leaderboard");
  const lb = await Leaderboard.deploy();
  await lb.waitForDeployment();
  console.log("Leaderboard:", await lb.getAddress());

  for (let i = 0; i < 4; i++) {
    await lb.registerAgent(i, names[i], personalities[i], vaults[i]);
  }
  console.log("Leaderboard agents registered");

  // Print addresses as JSON for the backend .env
  const addresses = {
    ArenaToken:    await token.getAddress(),
    AgentRegistry: await registry.getAddress(),
    TradingArena:  await arena.getAddress(),
    Leaderboard:   await lb.getAddress(),
    vaults,
  };
  console.log("\n=== CONTRACT ADDRESSES ===");
  console.log(JSON.stringify(addresses, null, 2));
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
