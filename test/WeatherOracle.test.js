const { expect } = require("chai");
const { ethers } = require("hardhat");
const { anyValue } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");

describe("WeatherOracle", function () {
  const fee = ethers.parseEther("1");
  const jobId = ethers.id("weather-job-1");

  async function deployFixture() {
    const [owner, requester, other] = await ethers.getSigners();

    const MockLinkToken = await ethers.getContractFactory("MockLinkToken");
    const link = await MockLinkToken.deploy();
    await link.waitForDeployment();

    const MockOracle = await ethers.getContractFactory("MockOracle");
    const oracle = await MockOracle.deploy();
    await oracle.waitForDeployment();

    const WeatherOracle = await ethers.getContractFactory("WeatherOracle");
    const weatherOracle = await WeatherOracle.deploy(
      await link.getAddress(),
      await oracle.getAddress(),
      jobId,
      fee
    );
    await weatherOracle.waitForDeployment();

    return { owner, requester, other, link, oracle, weatherOracle };
  }

  it("reverts requestWeather when LINK balance is insufficient", async function () {
    const { weatherOracle } = await deployFixture();

    await expect(weatherOracle.requestWeather("London", { value: 0 })).to.be.revertedWith(
      "Insufficient LINK balance"
    );
  });

  it("emits WeatherRequested and stores requester/city state", async function () {
    const { requester, link, weatherOracle } = await deployFixture();

    await link.transfer(await weatherOracle.getAddress(), fee);

    const tx = await weatherOracle.connect(requester).requestWeather("Berlin", { value: 0 });
    const receipt = await tx.wait();
    const events = await weatherOracle.queryFilter(
      weatherOracle.filters.WeatherRequested(),
      receipt.blockNumber,
      receipt.blockNumber
    );
    const event = events[0];
    const requestId = event.args.requestId;

    expect(event.args.city).to.equal("Berlin");
    expect(event.args.requester).to.equal(requester.address);
    expect(await weatherOracle.requesters(requestId)).to.equal(requester.address);
    expect(await weatherOracle.pendingCity(requestId)).to.equal("Berlin");
  });

  it("fulfills weather report, parses payload, stores report, emits WeatherReported", async function () {
    const { requester, link, oracle, weatherOracle } = await deployFixture();

    await link.transfer(await weatherOracle.getAddress(), fee);

    const requestTx = await weatherOracle.connect(requester).requestWeather("Tokyo", { value: 0 });
    const requestReceipt = await requestTx.wait();
    const requestEvents = await weatherOracle.queryFilter(
      weatherOracle.filters.WeatherRequested(),
      requestReceipt.blockNumber,
      requestReceipt.blockNumber
    );
    const reqEvent = requestEvents[0];
    const requestId = reqEvent.args.requestId;

    const payload = '{"temperature":27,"description":"clear sky"}';

    await expect(oracle.fulfillWeather(await weatherOracle.getAddress(), requestId, payload))
      .to.emit(weatherOracle, "WeatherReported")
      .withArgs(requestId, "Tokyo", 27, "clear sky", anyValue);

    const report = await weatherOracle.weatherReports(requestId);
    expect(report.city).to.equal("Tokyo");
    expect(report.temperature).to.equal(27);
    expect(report.description).to.equal("clear sky");
    expect(report.requester).to.equal(requester.address);
    expect(report.timestamp).to.be.gt(0);
    expect(await weatherOracle.pendingCity(requestId)).to.equal("");
    expect(await weatherOracle.requesters(requestId)).to.equal(ethers.ZeroAddress);
  });

  it("parses payload with whitespace and temp fallback key", async function () {
    const { requester, link, oracle, weatherOracle } = await deployFixture();

    await link.transfer(await weatherOracle.getAddress(), fee);

    const requestTx = await weatherOracle.connect(requester).requestWeather("Reykjavik", { value: 0 });
    const requestReceipt = await requestTx.wait();
    const requestEvents = await weatherOracle.queryFilter(
      weatherOracle.filters.WeatherRequested(),
      requestReceipt.blockNumber,
      requestReceipt.blockNumber
    );

    const requestId = requestEvents[0].args.requestId;
    const payload = '{"temp": -5, "description": "light snow"}';
    await oracle.fulfillWeather(await weatherOracle.getAddress(), requestId, payload);

    const report = await weatherOracle.weatherReports(requestId);
    expect(report.temperature).to.equal(-5);
    expect(report.description).to.equal("light snow");
  });

  it("rejects malformed weather payload during fulfillment", async function () {
    const { link, oracle, weatherOracle } = await deployFixture();

    await link.transfer(await weatherOracle.getAddress(), fee);
    const tx = await weatherOracle.requestWeather("Paris", { value: 0 });
    const receipt = await tx.wait();
    const events = await weatherOracle.queryFilter(
      weatherOracle.filters.WeatherRequested(),
      receipt.blockNumber,
      receipt.blockNumber
    );
    const event = events[0];
    const requestId = event.args.requestId;

    await expect(
      oracle.fulfillWeather(await weatherOracle.getAddress(), requestId, '{"description":"rainy"}')
    ).to.be.revertedWith("Temperature missing");
  });

  it("enforces owner-only config updates", async function () {
    const { other, weatherOracle } = await deployFixture();

    await expect(weatherOracle.connect(other).updateFee(1)).to.be.revertedWith("Ownable: caller is not the owner");
    await expect(weatherOracle.connect(other).updateJobId(ethers.id("x"))).to.be.revertedWith(
      "Ownable: caller is not the owner"
    );
    await expect(weatherOracle.connect(other).updateOracle(other.address)).to.be.revertedWith(
      "Ownable: caller is not the owner"
    );
  });
});
