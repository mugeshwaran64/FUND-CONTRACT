const { expect } = require("chai");
const { ethers } = require("hardhat");


describe("Crowdfund", function () {
async function deployFixture() {
const [owner, alice, bob] = await ethers.getSigners();
const Crowdfund = await ethers.getContractFactory("Crowdfund");
const crowdfund = await Crowdfund.deploy();
await crowdfund.waitForDeployment();
return { crowdfund, owner, alice, bob };
}


it("creates a campaign", async () => {
const { crowdfund, owner } = await deployFixture();
const goal = ethers.parseEther("1");
const now = (await ethers.provider.getBlock("latest")).timestamp;
const deadline = now + 7 * 24 * 60 * 60;
const tx = await crowdfund.connect(owner).createCampaign("Test", "Desc", goal, deadline);
const rc = await tx.wait();
const id = rc.logs[0].args.id;
const c = await crowdfund.getCampaign(id);
expect(c.owner).to.equal(owner.address);
expect(c.goal).to.equal(goal);
});


it("donates and withdraws when goal met", async () => {
const { crowdfund, owner, alice, bob } = await deployFixture();
const goal = ethers.parseEther("1");
const now = (await ethers.provider.getBlock("latest")).timestamp;
const deadline = now + 7 * 24 * 60 * 60;
const tx = await crowdfund.createCampaign("A", "B", goal, deadline);
const id = (await tx.wait()).logs[0].args.id;


await crowdfund.connect(alice).donate(id, { value: ethers.parseEther("0.4") });
await crowdfund.connect(bob).donate(id, { value: ethers.parseEther("0.6") });


await expect(crowdfund.connect(owner).withdraw(id))
.to.emit(crowdfund, "Withdrawn");
});


it("refunds when goal not met after deadline", async () => {
const { crowdfund, alice } = await deployFixture();
const goal = ethers.parseEther("10");
const now = (await ethers.provider.getBlock("latest")).timestamp;
const deadline = now + 3; // 3 seconds
const tx = await crowdfund.createCampaign("A", "B", goal, deadline);
const id = (await tx.wait()).logs[0].args.id;


await crowdfund.connect(alice).donate(id, { value: ethers.parseEther("1") });


// advance time
await ethers.provider.send("evm_increaseTime", [10]);
await ethers.provider.send("evm_mine");


await expect(crowdfund.connect(alice).refund(id))
.to.emit(crowdfund, "Refunded");
});
});