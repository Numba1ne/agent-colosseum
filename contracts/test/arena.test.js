const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TradingArena", function () {
  let token, arena, owner, trader;

  beforeEach(async function () {
    [owner, trader] = await ethers.getSigners();

    const ArenaToken   = await ethers.getContractFactory("ArenaToken");
    token = await ArenaToken.deploy(ethers.parseEther("1000000"));

    const TradingArena = await ethers.getContractFactory("TradingArena");
    arena = await TradingArena.deploy(await token.getAddress());

    await token.approve(await arena.getAddress(), ethers.parseEther("100000"));
    await arena.addLiquidity(ethers.parseEther("100000"), { value: ethers.parseEther("10") });
  });

  it("returns a non-zero price after seeding", async function () {
    expect(await arena.getPrice()).to.be.gt(0);
  });

  it("buy increases token balance", async function () {
    const before = await token.balanceOf(trader.address);
    await arena.connect(trader).buy({ value: ethers.parseEther("0.1") });
    expect(await token.balanceOf(trader.address)).to.be.gt(before);
  });

  it("sell decreases token balance", async function () {
    await arena.connect(trader).buy({ value: ethers.parseEther("0.1") });
    const tokenBal = await token.balanceOf(trader.address);
    await token.connect(trader).approve(await arena.getAddress(), tokenBal);
    await arena.connect(trader).sell(tokenBal);
    expect(await token.balanceOf(trader.address)).to.equal(0);
  });
});
