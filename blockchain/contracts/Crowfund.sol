// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "node_modules/@openzeppelin/contracts/security/ReentrancyGuard.sol";


contract Crowfund is ReentrancyGuard {

    struct Campaign {
        address owner;
        string title;
        string description;
        uint256 goal;
        uint256 deadline;
        uint256 raised;
        bool withdrawn;
        bool exists;
    }

    uint256 public campaignCount;
    mapping(uint256 => Campaign) public campaigns;
    mapping(uint256 => mapping(address => uint256)) public contributions;

    event CampaignCreated(uint256 id, address owner, string title, uint256 goal, uint256 deadline);
    event Donated(uint256 id, address donor, uint256 amount);
    event Withdrawn(uint256 id, address owner, uint256 amount);
    event Refunded(uint256 id, address donor, uint256 amount);

    function createCampaign(
        string memory _title,
        string memory _description,
        uint256 _goal,
        uint256 _deadline
    ) external {
        campaignCount += 1;
        uint256 id = campaignCount;

        campaigns[id] = Campaign({
            owner: msg.sender,
            title: _title,
            description: _description,
            goal: _goal,
            deadline: _deadline,
            raised: 0,
            withdrawn: false,
            exists: true
        });

        emit CampaignCreated(id, msg.sender, _title, _goal, _deadline);
    }

    function donate(uint256 _id) external payable nonReentrant {
        Campaign storage c = campaigns[_id];
        require(c.exists, "Campaign not found");
        require(msg.value > 0, "No ETH sent");
        require(block.timestamp < c.deadline, "Deadline passed");

        c.raised += msg.value;
        contributions[_id][msg.sender] += msg.value;
        emit Donated(_id, msg.sender, msg.value);
    }

    function withdraw(uint256 _id) external nonReentrant {
        Campaign storage c = campaigns[_id];
        require(c.exists, "Campaign not found");
        require(msg.sender == c.owner, "Not owner");
        require(!c.withdrawn, "Already withdrawn");
        require(c.raised >= c.goal, "Goal not reached");

        uint256 amount = c.raised;
        c.withdrawn = true;
        c.raised = 0;

        (bool ok, ) = payable(c.owner).call{value: amount}("");
        require(ok, "Transfer failed");

        emit Withdrawn(_id, c.owner, amount);
    }

    function refund(uint256 _id) external nonReentrant {
        Campaign storage c = campaigns[_id];
        require(c.exists, "Campaign not found");
        require(block.timestamp >= c.deadline, "Deadline not reached");
        require(c.raised < c.goal, "Goal reached");

        uint256 contributed = contributions[_id][msg.sender];
        require(contributed > 0, "Nothing to refund");

        contributions[_id][msg.sender] = 0;
        (bool ok, ) = payable(msg.sender).call{value: contributed}("");
        require(ok, "Refund failed");

        emit Refunded(_id, msg.sender, contributed);
    }

    function getCampaign(uint256 _id) external view returns (Campaign memory) {
        Campaign memory c = campaigns[_id];
        require(c.exists, "Campaign not found");
        return c;
    }

    function timeNow() external view returns (uint256) {
        return block.timestamp;
    }
}
